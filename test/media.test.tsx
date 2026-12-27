import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { toast } from "sonner";
import { AuthForm } from "@/components/auth/auth-form";
import { CategoryManager } from "@/components/catalogue/category-manager";
import { CustomerProfile } from "@/components/dashboard/customer-dashboard";
import { ManagerPackages } from "@/components/dashboard/manager-packages";
import { uploadImage } from "@/lib/media";

const mocks = vi.hoisted(() => ({
  signup: vi.fn(),
  refetch: vi.fn(),
  account: vi.fn(),
  http: vi.fn<typeof fetch>(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/components/auth/dashboard-guard", () => ({ useDashboardAccount: mocks.account }));
vi.mock("@/lib/auth-client", () => ({
  useViewer: () => ({ viewer: null, pending: false, refetch: mocks.refetch }),
  authClient: {
    signUp: { email: mocks.signup },
    token: async () => ({ data: { token: "issued" } }),
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));

const user = { id: "guest", email: "mira@example.test", name: "Mira Hassan" };
const profile = { user, role: "Customer", active: true, version: 1 };
const file = new File(["test"], "photo.png", { type: "image/png" });
const photo = { id: "0123456789abcdef01234567", url: "https://i.ibb.co/one/photo.webp" };
const response = (data: unknown) => Response.json({ data });
const button = (name: string) => screen.getByRole("button", { name });
function select(label: string, files = [file]) {
  fireEvent.change(screen.getByLabelText(label), { target: { files } });
}
function enter(name: string, value: string) {
  fireEvent.change(document.querySelector(`[name="${name}"]`)!, { target: { value } });
}
function mount(child: React.ReactNode) {
  render(<QueryClientProvider client={new QueryClient()}>{child}</QueryClientProvider>);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mocks.http);
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
  mocks.account.mockReturnValue(profile);
});
afterEach(cleanup);

test("invalid files stay local and failed uploads never expose provider payloads", async () => {
  await expect(
    uploadImage(new File(["bad"], "test.svg", { type: "image/svg+xml" }), "avatar"),
  ).rejects.toThrow("JPEG");
  await expect(
    uploadImage(new File([], "empty.png", { type: "image/png" }), "item"),
  ).rejects.toThrow("10 MB");
  expect(mocks.http).not.toHaveBeenCalled();
  mocks.http.mockResolvedValueOnce(
    Response.json({ error: { message: "secret" } }, { status: 503 }),
  );
  await expect(uploadImage(file, "package")).rejects.toThrow("temporarily unavailable");
  mocks.http.mockResolvedValueOnce(response({ ...photo, url: "http://unsafe.test/" }));
  await expect(uploadImage(file, "package")).rejects.toThrow("Couldn’t upload");
});

test.each([true, false])(
  "registration creates the account before attaching an optional photo (upload success %s)",
  async (success) => {
    mocks.signup.mockResolvedValue({ data: { user }, error: null });
    mocks.http
      .mockResolvedValueOnce(response(profile))
      .mockResolvedValueOnce(success ? response(photo) : new Response(null, { status: 502 }))
      .mockResolvedValueOnce(response({ ...profile, version: 2 }));
    mount(<AuthForm mode="register" />);
    enter("name", user.name);
    enter("email", user.email);
    enter("password", "test password");
    enter("confirmPassword", "test password");
    select("Profile photo");
    expect(screen.getByAltText("Profile photo preview").getAttribute("src")).toBe("blob:preview");
    expect(mocks.http).not.toHaveBeenCalled();
    fireEvent.click(button("Create account"));
    await waitFor(() => expect(mocks.refetch).toHaveBeenCalledOnce());
    expect(mocks.signup).toHaveBeenCalledBefore(mocks.http);
    expect(mocks.signup).toHaveBeenCalledWith(
      { name: user.name, email: user.email, password: "test password" },
      { disableSignal: true },
    );
    const [url, options] = mocks.http.mock.calls[1]!;
    expect(String(url)).toMatch(/\/media$/);
    expect(options?.headers).toEqual({ Authorization: "Bearer issued" });
    expect((options?.body as FormData).get("purpose")).toBe("avatar");
    expect((options?.body as FormData).get("file")).toBe(file);
    if (success) {
      expect(JSON.parse(String(mocks.http.mock.calls[2]![1]?.body))).toEqual({
        name: user.name,
        phone: "",
        address: "",
        imageId: photo.id,
      });
    } else {
      expect(mocks.http).toHaveBeenCalledTimes(2);
      expect(toast.warning).toHaveBeenCalledWith(expect.stringContaining("dashboard profile"));
    }
  },
);

test("customer removes the saved avatar and refreshes the session", async () => {
  mocks.http
    .mockResolvedValueOnce(response({ ...profile, user: { ...user, image: photo.url } }))
    .mockResolvedValueOnce(response({ ...profile, version: 2 }));
  mount(<CustomerProfile />);
  await screen.findByAltText("Profile photo preview");
  fireEvent.click(button("Remove"));
  fireEvent.click(button("Save profile"));
  await waitFor(() => expect(mocks.refetch).toHaveBeenCalledOnce());
  expect(mocks.http.mock.calls[1]![1]).toMatchObject({
    method: "PATCH",
    headers: { "If-Match": '"1"' },
  });
  expect(JSON.parse(String(mocks.http.mock.calls[1]![1]?.body))).toMatchObject({ imageId: null });
});

test("category creation can use a photo without typing an ID or choosing an icon", async () => {
  const category = {
    id: "cat",
    name: "Lunch",
    slug: "lunch",
    description: "Lunch menu",
    icon: null,
    image: photo.url,
    imageId: photo.id,
    active: true,
    packageCount: 0,
    version: 1,
  };
  mocks.account.mockReturnValue({ user, role: "Admin" });
  mocks.http
    .mockResolvedValueOnce(response([]))
    .mockResolvedValueOnce(response(photo))
    .mockResolvedValueOnce(response(category))
    .mockResolvedValueOnce(response([category]));
  mount(<CategoryManager />);
  await screen.findByText("No categories yet");
  fireEvent.click(button("Add category"));
  enter("name", category.name);
  enter("description", category.description);
  enter("icon", "");
  select("Category photo");
  fireEvent.click(button("Save category"));
  expect(await screen.findByText("Lunch")).toBeTruthy();
  expect((mocks.http.mock.calls[1]![1]?.body as FormData).get("purpose")).toBe("category");
  expect(JSON.parse(String(mocks.http.mock.calls[2]![1]?.body))).toMatchObject({
    imageId: photo.id,
    icon: null,
  });
});

test("leaving the package editor stops a pending upload and skips remaining files", async () => {
  mocks.account.mockReturnValue({ user, role: "Manager" });
  const pending = Promise.withResolvers<Response>();
  const uploads: AbortSignal[] = [];
  mocks.http.mockImplementation(async (input, init) => {
    if (String(input).endsWith("/categories")) return response([]);
    if (String(input).endsWith("/media")) {
      uploads.push(init!.signal!);
      return pending.promise;
    }
    return Response.json({ data: [], meta: { page: 1, pageSize: 12, total: 0, totalPages: 0 } });
  });
  mount(<ManagerPackages />);
  fireEvent.click(screen.getAllByRole("button", { name: "Create package" })[0]!);
  await screen.findByLabelText("Add photo");
  select("Add photo", [file, file]);
  await waitFor(() => expect(uploads).toHaveLength(1));
  fireEvent.click(button("Cancel"));
  expect(uploads[0]!.aborted).toBe(true);
  pending.resolve(response(photo));
  await screen.findByText("Package management");
  expect(uploads).toHaveLength(1);
});

test("manager retains photo order and attaches the dish separately using only media IDs", async () => {
  mocks.account.mockReturnValue({ user, role: "Manager" });
  const purposes: FormDataEntryValue[] = [];
  const saved = vi.fn();
  mocks.http.mockImplementation(async (input, init) => {
    if (String(input).endsWith("/categories")) return response([{ id: "lunch", name: "Lunch" }]);
    if (String(input).endsWith("/media")) {
      purposes.push((init?.body as FormData).get("purpose")!);
      return response({ id: "image-" + purposes.length, url: photo.url });
    }
    if (init?.method === "POST") {
      const body = JSON.parse(String(init.body));
      saved(body);
      return response({ ...body, id: "package-1", version: 1 });
    }
    return Response.json({ data: [], meta: { page: 1, pageSize: 12, total: 0, totalPages: 0 } });
  });
  mount(<ManagerPackages />);
  fireEvent.click(screen.getAllByRole("button", { name: "Create package" })[0]!);
  await screen.findByLabelText("Add photo");
  enter("name", "Garden feast");
  enter("description", "An outdoor lunch");
  enter("categoryId", "lunch");
  enter("price", "550");
  enter("minGuests", "20");
  enter("menu.0.name", "Salad");
  enter("menu.0.foodCategory", "Starter");
  enter("menu.0.description", "With herbs");
  select("Add photo", [file, file]);
  await screen.findByAltText("Garden feast photo 2");
  select("Add item photo");
  await screen.findByLabelText("Replace item photo");
  fireEvent.click(button("Create package"));
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(purposes).toEqual(["package", "package", "item"]);
  expect(saved.mock.calls[0]![0]).toMatchObject({
    imageIds: ["image-1", "image-2"],
    menu: [{ imageId: "image-3" }],
  });
  expect(JSON.stringify(saved.mock.calls[0])).not.toContain(photo.url);
});

const offer = {
  id: "garden",
  version: 2,
  name: "Garden feast",
  description: "An outdoor lunch",
  categoryId: "lunch",
  imageIds: [photo.id],
  images: [photo.url],
  unitPriceMinor: 55000,
  minGuests: 20,
  menu: [{ itemId: "dish", name: "Salad", foodCategory: "Starter", description: "With herbs" }],
  available: true,
  visibility: "Public",
};

test("manager sees the category and saves against the original revision after a refresh", async () => {
  mocks.account.mockReturnValue({ user, role: "Manager" });
  const save = vi.fn();
  mocks.http.mockImplementation(async (input, init) => {
    if (String(input).endsWith("/categories")) return response([{ id: "lunch", name: "Lunch" }]);
    if (init?.method === "PATCH") {
      save(new Headers(init.headers).get("If-Match"));
      return new Response(null, { status: 412 });
    }
    if (String(input).endsWith("/garden")) return response(offer);
    return Response.json({
      data: [offer],
      meta: { page: 1, pageSize: 12, total: 1, totalPages: 1 },
    });
  });
  const client = new QueryClient();
  const workspace = () => (
    <QueryClientProvider client={client}>
      <ManagerPackages />
    </QueryClientProvider>
  );
  const { rerender } = render(workspace());
  await screen.findByText("Lunch");
  fireEvent.click(button("Edit"));
  await screen.findByText("Edit package");
  enter("name", "Garden picnic");
  client.setQueryData(["manager", "package", user.id, offer.id], { ...offer, version: 3 });
  rerender(workspace());
  fireEvent.click(button("Save package"));
  await waitFor(() => expect(save).toHaveBeenCalledWith('"2"'));
});

test("archiving the last package on page two returns the manager to page one", async () => {
  mocks.account.mockReturnValue({ user, role: "Manager" });
  let archived = false;
  mocks.http.mockImplementation(async (input, init) => {
    if (String(input).endsWith("/categories")) return response([]);
    if (init?.method === "DELETE") {
      archived = true;
      return new Response(null, { status: 204 });
    }
    const page = Number(new URL(String(input), window.location.origin).searchParams.get("page"));
    const first = { ...offer, id: "buffet", name: "Buffet" };
    return Response.json({
      data: page === 1 ? [first] : archived ? [] : [offer],
      meta: { page, pageSize: 12, total: archived ? 12 : 13, totalPages: archived ? 1 : 2 },
    });
  });
  mount(<ManagerPackages />);
  fireEvent.click(await screen.findByRole("button", { name: "Next" }));
  fireEvent.click(await screen.findByRole("button", { name: "Archive Garden feast" }));
  fireEvent.click(button("Archive package"));
  await screen.findByText("Buffet");
  expect(archived).toBe(true);
  expect(screen.queryByRole("navigation", { name: "Package pages" })).toBeNull();
});
