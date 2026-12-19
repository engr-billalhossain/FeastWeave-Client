import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { CategoryManager } from "@/components/catalogue/category-manager";
import CategoriesPage from "@/app/dashboard/[role]/categories/page";

const mocks = vi.hoisted(() => ({ account: vi.fn(), http: vi.fn<typeof fetch>() }));
vi.mock("@/components/auth/dashboard-guard", () => ({ useDashboardAccount: mocks.account }));
vi.mock("@/lib/auth-client", () => ({
  authClient: { token: async () => ({ data: { token: "issued" } }) },
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("Not found");
  },
}));

const category = {
  id: "cat-1",
  name: "Outdoor",
  description: "Garden lunches",
  slug: "outdoor",
  icon: "trees",
  active: true,
  imageId: null,
  image: null,
  packageCount: 0,
  version: 3,
};
const response = (data: unknown) => Response.json({ data });
const button = (name: string) => screen.getByRole("button", { name });
function mount() {
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <CategoryManager />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mocks.http);
  mocks.account.mockReturnValue({ user: { id: "a1" }, role: "Admin" });
});
afterEach(cleanup);

test("only the admin workspace renders category controls or starts protected reads", async () => {
  await expect(CategoriesPage({ params: Promise.resolve({ role: "manager" }) })).rejects.toThrow(
    "Not found",
  );
  mocks.account.mockReturnValue({ user: { id: "m1" }, role: "Manager" });
  mount();
  expect(screen.queryByRole("button")).toBeNull();
  expect(mocks.http).not.toHaveBeenCalled();
});

test("admins can add a hidden category with an automatically generated slug", async () => {
  const hidden = { ...category, active: false };
  mocks.http
    .mockResolvedValueOnce(response([]))
    .mockResolvedValueOnce(response(hidden))
    .mockResolvedValueOnce(response([hidden]));
  mount();
  await screen.findByText("No categories yet");
  fireEvent.click(button("Add category"));
  fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: category.name } });
  fireEvent.change(screen.getByLabelText(/^Description/), {
    target: { value: category.description },
  });
  fireEvent.change(screen.getByLabelText("Icon"), { target: { value: "trees" } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(button("Save category"));
  expect(await screen.findByText("Hidden")).toBeTruthy();
  const [url, options] = mocks.http.mock.calls[1]!;
  expect(String(url)).toMatch(/\/admin\/categories$/);
  expect(options).toMatchObject({ method: "POST", headers: { Authorization: "Bearer issued" } });
  expect(JSON.parse(String(options?.body))).toEqual({
    name: "Outdoor",
    description: "Garden lunches",
    icon: "trees",
    imageId: null,
    active: false,
  });
});

test("stale edits keep the reviewed version, refresh the list and explain how to recover", async () => {
  mocks.http
    .mockResolvedValueOnce(response([category]))
    .mockResolvedValueOnce(new Response(null, { status: 412 }))
    .mockResolvedValueOnce(response([{ ...category, name: "Garden", version: 4 }]));
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Edit Outdoor" }));
  fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Picnic" } });
  fireEvent.click(button("Save category"));
  expect((await screen.findByRole("alert")).textContent).toContain("latest list");
  expect(mocks.http.mock.calls[1]?.[1]).toMatchObject({
    method: "PATCH",
    headers: { "If-Match": '"3"' },
  });
  expect(await screen.findByText("Garden")).toBeTruthy();
  expect(screen.getByDisplayValue("Picnic")).toBeTruthy();
});

test("the package count blocks unsafe deletion and unreferenced categories need confirmation", async () => {
  mocks.http
    .mockResolvedValueOnce(
      response([category, { ...category, id: "cat-2", name: "Lunch", packageCount: 2 }]),
    )
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(response([]));
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Delete Lunch" }));
  expect(screen.getByText(/2 packages.*Reassign or archive/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Delete category" })).toBeNull();
  fireEvent.click(button("Got it"));
  fireEvent.click(button("Delete Outdoor"));
  expect(mocks.http).toHaveBeenCalledOnce();
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: "Delete category" }),
  );
  await waitFor(() => expect(screen.getByText("No categories yet")).toBeTruthy());
  expect(mocks.http.mock.calls[1]?.[0]).toMatch(/\/admin\/categories\/cat-1$/);
  expect(mocks.http.mock.calls[1]?.[1]).toMatchObject({
    method: "DELETE",
    headers: { "If-Match": '"3"' },
  });
});
