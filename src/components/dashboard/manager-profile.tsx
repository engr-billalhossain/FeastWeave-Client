"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { EmailSettings } from "@/components/auth/email-settings";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { PhotoPicker } from "@/components/ui/photo-picker";
import { Skeleton } from "@/components/ui/skeleton";
import { useViewer } from "@/lib/auth-client";
import {
  getManagerProfile,
  ManagerProfileError,
  updateManagerBusiness,
  updateManagerPersonalProfile,
  type ManagerProfile,
} from "@/lib/manager-profile";
import { uploadImage } from "@/lib/media";

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]">
      {children}
    </section>
  );
}

function PanelHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="border-b border-[#edf0eb] px-5 py-5 sm:px-6">
      <h2 className="font-heading text-base font-semibold text-[#23372f]">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function RetryPanel({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div className="rounded-2xl border border-[#e7e9e4] bg-white p-6">
      <p role="alert" className="text-sm text-rose-800">
        {error instanceof ManagerProfileError
          ? error.message
          : "We couldn’t load your manager profile. Check your connection and try again."}
      </p>
      <Button variant="outline" className="mt-4" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

export function ManagerProfile() {
  const account = useDashboardAccount();
  const profile = useQuery({
    queryKey: ["manager-profile", account.user.id],
    queryFn: ({ signal }) => getManagerProfile(signal),
    retry: false,
  });

  if (profile.isPending) {
    return (
      <div role="status" aria-label="Loading profile" className="space-y-5">
        <Skeleton className="h-16 w-64" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }
  if (profile.isError)
    return <RetryPanel error={profile.error} retry={() => void profile.refetch()} />;
  return (
    <>
      <ManagerProfileForms
        key={`${profile.data.user.id}:${profile.data.version}`}
        profile={profile.data}
      />
      <EmailSettings />
    </>
  );
}

function ManagerProfileForms({ profile }: { profile: ManagerProfile }) {
  const account = useDashboardAccount();
  const { refetch: refreshViewer } = useViewer();
  const queries = useQueryClient();
  const [name, setName] = useState(profile.user.name);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [address, setAddress] = useState(profile.address ?? "");
  const [photo, setPhoto] = useState<File | null>();
  const [businessName, setBusinessName] = useState(profile.business?.name ?? "");
  const [businessDescription, setBusinessDescription] = useState(
    profile.business?.description ?? "",
  );
  const [businessPhone, setBusinessPhone] = useState(profile.business?.phone ?? "");
  const [businessAddress, setBusinessAddress] = useState(profile.business?.address ?? "");
  const [businessPhoto, setBusinessPhoto] = useState<File | null>();

  const personalErrors = useMemo(
    () => ({
      name:
        name.trim().length < 2 || name.trim().length > 80
          ? "Name must be between 2 and 80 characters."
          : "",
      phone: phone.trim().length > 32 ? "Use 32 characters or fewer." : "",
      address: address.trim().length > 500 ? "Use 500 characters or fewer." : "",
    }),
    [name, phone, address],
  );
  const businessErrors = useMemo(
    () => ({
      name:
        businessName.trim().length < 2 || businessName.trim().length > 160
          ? "Business name must be between 2 and 160 characters."
          : "",
      description: !businessDescription.trim()
        ? "Enter a description."
        : businessDescription.trim().length > 3000
          ? "Use 3,000 characters or fewer."
          : "",
      phone: !businessPhone.trim()
        ? "Enter a business phone."
        : businessPhone.trim().length > 32
          ? "Use 32 characters or fewer."
          : "",
      address: !businessAddress.trim()
        ? "Enter a business address."
        : businessAddress.trim().length > 500
          ? "Use 500 characters or fewer."
          : "",
    }),
    [businessName, businessDescription, businessPhone, businessAddress],
  );
  const personalInvalid = Object.values(personalErrors).some(Boolean);
  const businessInvalid = Object.values(businessErrors).some(Boolean);

  const savePersonal = useMutation({
    mutationFn: async () => {
      const imageId = photo ? (await uploadImage(photo, "avatar")).id : photo;
      return updateManagerPersonalProfile(profile.version, { name, phone, address, imageId });
    },
    onSuccess: (updated) => {
      setPhoto(undefined);
      queries.setQueryData(["manager-profile", account.user.id], {
        ...updated,
        business: profile.business,
      });
      void queries.invalidateQueries({ queryKey: ["dashboard", account.user.id] });
      void refreshViewer();
      toast.success("Your personal profile has been updated.");
    },
    onError: (error: Error) => toast.error(error.message || "Couldn’t save your personal profile."),
  });
  const saveBusiness = useMutation({
    mutationFn: async () => {
      const imageId = businessPhoto
        ? (await uploadImage(businessPhoto, "business")).id
        : businessPhoto;
      return updateManagerBusiness(profile.business?.version ?? profile.version, {
        name: businessName,
        description: businessDescription,
        phone: businessPhone,
        address: businessAddress,
        imageId,
      });
    },
    onSuccess: () => {
      setBusinessPhoto(undefined);
      toast.success("Your business information has been updated.");
      void queries.invalidateQueries({ queryKey: ["manager-profile", account.user.id] });
      void queries.invalidateQueries({ queryKey: ["dashboard", account.user.id] });
    },
    onError: (error: Error) =>
      toast.error(error.message || "Couldn’t save your business information."),
  });

  return (
    <div className="space-y-6">
      <header className="mb-1">
        <p className="text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">
          Manager workspace
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.04em] text-[#23372f] sm:text-[2.4rem]">
          Profile
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Keep your personal contact details and catering business information up to date.
        </p>
      </header>

      <Panel>
        <PanelHeading
          title="Personal information"
          description="Your sign-in email is managed through your verified identity."
        />
        <form
          className="space-y-5 p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (!personalInvalid && !savePersonal.isPending) savePersonal.mutate();
          }}
        >
          <PhotoPicker
            key={profile.version}
            label="Profile photo"
            avatar
            current={profile.user.image}
            disabled={savePersonal.isPending}
            onChange={setPhoto}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="space-y-2 text-sm font-medium text-[#34473c]">
              Full name
              <Input
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={Boolean(personalErrors.name)}
                aria-describedby={personalErrors.name ? "manager-name-error" : undefined}
              />
              {personalErrors.name && (
                <span id="manager-name-error" className="block text-xs text-rose-700">
                  {personalErrors.name}
                </span>
              )}
            </label>
            <label className="space-y-2 text-sm font-medium text-[#34473c]">
              Email address
              <Input
                type="email"
                autoComplete="email"
                value={profile.user.email}
                readOnly
                aria-readonly="true"
                className="bg-[#f7f8f6]"
              />
              <span className="block text-xs font-normal text-muted-foreground">
                Email changes require identity verification.
              </span>
            </label>
            <label className="space-y-2 text-sm font-medium text-[#34473c]">
              Personal phone
              <Input
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                aria-invalid={Boolean(personalErrors.phone)}
                aria-describedby={personalErrors.phone ? "manager-phone-error" : undefined}
              />
              {personalErrors.phone && (
                <span id="manager-phone-error" className="block text-xs text-rose-700">
                  {personalErrors.phone}
                </span>
              )}
            </label>
            <label className="space-y-2 text-sm font-medium text-[#34473c] sm:col-span-2">
              Personal address
              <Textarea
                autoComplete="street-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                aria-invalid={Boolean(personalErrors.address)}
                aria-describedby={personalErrors.address ? "manager-address-error" : undefined}
              />
              {personalErrors.address && (
                <span id="manager-address-error" className="block text-xs text-rose-700">
                  {personalErrors.address}
                </span>
              )}
            </label>
          </div>
          {savePersonal.isError && (
            <p role="alert" className="text-sm text-rose-700">
              {savePersonal.error.message || "Couldn’t save your personal profile."}
            </p>
          )}
          <div className="border-t border-[#edf0eb] pt-5">
            <Button type="submit" loading={savePersonal.isPending} disabled={personalInvalid}>
              {savePersonal.isPending && photo ? "Uploading and saving…" : "Save personal profile"}
            </Button>
          </div>
        </form>
      </Panel>

      <Panel>
        <PanelHeading
          title="Business information"
          description="These details help customers understand and contact your catering business."
        />
        <form
          className="space-y-5 p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (!businessInvalid && !saveBusiness.isPending) saveBusiness.mutate();
          }}
        >
          <PhotoPicker
            key={profile.business?.version}
            label="Business photo"
            current={profile.business?.image}
            disabled={saveBusiness.isPending}
            onChange={setBusinessPhoto}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="space-y-2 text-sm font-medium text-[#34473c] sm:col-span-2">
              Business name
              <Input
                autoComplete="organization"
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                aria-invalid={Boolean(businessErrors.name)}
                aria-describedby={businessErrors.name ? "business-name-error" : undefined}
              />
              {businessErrors.name && (
                <span id="business-name-error" className="block text-xs text-rose-700">
                  {businessErrors.name}
                </span>
              )}
            </label>
            <label className="space-y-2 text-sm font-medium text-[#34473c] sm:col-span-2">
              Business description
              <Textarea
                value={businessDescription}
                onChange={(event) => setBusinessDescription(event.target.value)}
                maxLength={3000}
                aria-describedby="business-description-count"
              />
              <span
                id="business-description-count"
                className="block text-xs font-normal text-muted-foreground"
              >
                {businessDescription.length} of 3,000 characters
              </span>
              {businessErrors.description && (
                <span className="block text-xs text-rose-700">{businessErrors.description}</span>
              )}
            </label>
            <label className="space-y-2 text-sm font-medium text-[#34473c]">
              Business phone
              <Input
                autoComplete="tel"
                value={businessPhone}
                onChange={(event) => setBusinessPhone(event.target.value)}
                aria-invalid={Boolean(businessErrors.phone)}
                aria-describedby={businessErrors.phone ? "business-phone-error" : undefined}
              />
              {businessErrors.phone && (
                <span id="business-phone-error" className="block text-xs text-rose-700">
                  {businessErrors.phone}
                </span>
              )}
            </label>
            <label className="space-y-2 text-sm font-medium text-[#34473c] sm:col-span-2">
              Business address
              <Textarea
                autoComplete="street-address"
                value={businessAddress}
                onChange={(event) => setBusinessAddress(event.target.value)}
                aria-invalid={Boolean(businessErrors.address)}
                aria-describedby={businessErrors.address ? "business-address-error" : undefined}
              />
              {businessErrors.address && (
                <span id="business-address-error" className="block text-xs text-rose-700">
                  {businessErrors.address}
                </span>
              )}
            </label>
          </div>
          {saveBusiness.isError && (
            <p role="alert" className="text-sm text-rose-700">
              {saveBusiness.error.message || "Couldn’t save your business information."}
            </p>
          )}
          <div className="border-t border-[#edf0eb] pt-5">
            <Button type="submit" loading={saveBusiness.isPending} disabled={businessInvalid}>
              Save business information
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
