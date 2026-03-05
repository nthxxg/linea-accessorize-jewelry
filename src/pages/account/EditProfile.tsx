import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera, Lock, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { toast } from "@/hooks/use-toast";

interface ProfileFormData {
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
}

const MOCK_PROFILE: ProfileFormData = {
  fullName: "Sophia Laurent",
  email: "sophia.laurent@email.com",
  phone: "+84 901 234 567",
  avatarUrl: undefined,
};

const profileSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  phone: z
    .string()
    .optional()
    .refine(
      (v) => !v || /^[\+\d\s\-\(\)]{7,15}$/.test(v),
      "Enter a valid phone number"
    ),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function EditProfile() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    MOCK_PROFILE.avatarUrl ?? null
  );
  const [saving, setSaving] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: MOCK_PROFILE.fullName,
      phone: MOCK_PROFILE.phone ?? "",
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setAvatarPreview(url);
  };

  const handleSubmit = async (_values: ProfileFormValues) => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 1500));
    setSaving(false);
    toast({
      title: "Profile updated",
      description: "Your changes have been saved.",
      className:
        "border-green-200 bg-green-50 text-green-900 [&>div]:text-green-700",
    });
  };

  const handleCancel = () => {
    form.reset();
    setAvatarPreview(MOCK_PROFILE.avatarUrl ?? null);
  };

  const initials = MOCK_PROFILE.fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="px-10 py-10 flex-1">
      {/* Page header */}
      <h1 className="font-serif text-2xl text-foreground tracking-tight">
        Edit Profile
      </h1>
      <p className="text-sm text-muted-foreground mt-1">
        Manage your personal information
      </p>

      {/* Form card */}
      <Card className="mt-8 max-w-[480px] rounded-2xl shadow-sm">
        <CardContent className="px-8 pt-8 pb-8">
          {/* Avatar upload */}
          <div className="flex flex-col items-center mb-8">
            <div className="relative">
              <Avatar
                className="h-20 w-20 ring-2 ring-offset-2"
                style={{ "--tw-ring-color": "hsl(var(--gold))" } as React.CSSProperties}
              >
                <AvatarImage src={avatarPreview ?? undefined} alt="Profile photo" />
                <AvatarFallback
                  className="text-lg font-serif font-medium"
                  style={{
                    background: "hsl(var(--gold) / 0.15)",
                    color: "hsl(var(--gold))",
                  }}
                >
                  {initials}
                </AvatarFallback>
              </Avatar>

              {/* Camera overlay button */}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 h-7 w-7 rounded-full flex items-center justify-center shadow-md transition-opacity hover:opacity-90"
                style={{ background: "hsl(var(--gold))" }}
                aria-label="Change profile photo"
              >
                <Camera size={13} color="white" strokeWidth={2.5} />
              </button>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Click to change photo
            </p>
          </div>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleSubmit)}
              className="space-y-5"
            >
              {/* Full Name */}
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Full Name
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Sophia Laurent"
                        className="rounded-xl h-11"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Email — read only */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Email Address
                </label>
                <div className="relative">
                  <Lock
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    value={MOCK_PROFILE.email}
                    readOnly
                    disabled
                    className="pl-9 rounded-xl h-11 bg-muted/40 cursor-not-allowed text-muted-foreground"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Email address cannot be changed
                </p>
              </div>

              {/* Phone */}
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Phone Number{" "}
                      <span className="text-muted-foreground font-normal">
                        (optional)
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="+84 900 000 000"
                        className="rounded-xl h-11"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Save button */}
              <Button
                type="submit"
                disabled={saving}
                className="w-full h-11 rounded-xl font-medium text-sm mt-2"
                style={{
                  background: "hsl(var(--gold))",
                  color: "white",
                }}
              >
                {saving && (
                  <Loader2 size={16} className="animate-spin mr-2" />
                )}
                {saving ? "Saving…" : "Save Changes"}
              </Button>

              {/* Cancel */}
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="text-sm text-muted-foreground hover:text-foreground hover:underline transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
