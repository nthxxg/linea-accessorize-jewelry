
## Edit Profile Page — /account/profile

### What exists
- `AccountLayout` + `AccountSidebar` already built and working
- `AccountSidebar` has "My Profile" → `/account/profile` already in NAV_ITEMS
- Gold CSS variable `--gold: 36 47% 61%` defined in `index.css`
- `App.tsx` has `/account` route with nested children — just needs `profile` child added

### Files to create/modify

**1. `src/pages/account/EditProfile.tsx`** — new page
- Mock data: `MOCK_PROFILE: ProfileFormData = { fullName: "Sophia Laurent", email: "sophia.laurent@email.com", phone: "+84 901 234 567", avatarUrl: undefined }`
- `useState` for `avatarPreview` (string | null) — updated via `URL.createObjectURL` on file input change
- `useState` for `saving` (boolean) — drives spinner
- React Hook Form + Zod schema:
  - `fullName`: `z.string().min(2, "Name must be at least 2 characters")`
  - `email`: not in schema (read-only, displayed separately)
  - `phone`: `z.string().optional()`
- Submit handler: sets `saving=true`, waits 1.5s, randomly resolves (always success for mock), fires `toast()` from `@/hooks/use-toast`, sets `saving=false`

**Layout of the page:**
```
<div px-10 py-10>
  <h1 font-serif> Edit Profile </h1>
  <p muted-foreground> Manage your personal information </p>
  
  <Card max-w-[480px] rounded-2xl mt-8>
    <CardContent pt-8 pb-8 px-8>
      
      {/* Avatar upload */}
      <div flex flex-col items-center mb-8>
        <div relative>
          <Avatar h-20 w-20 ring-2 ring-[--gold]>
            <AvatarImage src={avatarPreview ?? avatarUrl} />
            <AvatarFallback gold bg>SL</AvatarFallback>
          </Avatar>
          <button absolute bottom-0 right-0 h-7 w-7 rounded-full gold bg>
            <Camera size=14 white />
          </button>
          <input type=file accept=image/* hidden ref=fileRef onChange=handleFileChange />
        </div>
        <p text-xs muted mt-2> Click to change photo </p>
      </div>
      
      <Form ...>
        {/* Full Name */}
        <FormField name=fullName ...>
          <Label> Full Name </Label>
          <Input placeholder="Sophia Laurent" />
          <FormMessage />
        </FormField>
        
        {/* Email — read only */}
        <div mt-4>
          <Label> Email Address </Label>
          <div relative>
            <Lock icon absolute left-3 muted />
            <Input value=email disabled pl-9 bg-muted/40 cursor-not-allowed />
          </div>
          <p text-xs muted> Email cannot be changed </p>
        </div>
        
        {/* Phone */}
        <FormField name=phone ...>
          <Label> Phone Number <span optional> (optional) </span> </Label>
          <Input placeholder="+84 900 000 000" />
          <FormMessage />
        </FormField>
        
        {/* Save button */}
        <Button full-width gold-bg white-text mt-6 disabled=saving>
          {saving ? <Loader2 spin /> : null} Save Changes
        </Button>
        
        {/* Cancel */}
        <div text-center mt-3>
          <button text-sm muted hover:underline onClick=reset> Cancel </button>
        </div>
      </Form>
    </CardContent>
  </Card>
</div>
```

**2. `src/App.tsx`** — add `<Route path="profile" element={<EditProfile />} />` inside the `/account` nested routes

### Toast behavior
- Use `toast()` from `@/hooks/use-toast` (shadcn toast, already wired)
- Success: `toast({ title: "Profile updated", description: "Your changes have been saved.", variant: "default" })` — add green styling via className
- Error: `toast({ title: "Something went wrong", description: "Please try again.", variant: "destructive" })`
- For mock: always succeed (no random failure needed)

### Spinner
- `Loader2` from lucide-react with `animate-spin` class inside the Save button when `saving === true`

### No new dependencies needed — react-hook-form + zod already installed
