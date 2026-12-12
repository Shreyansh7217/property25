# Property25 component inventory

Import from the local UI and layout modules. They use Tailwind 3.4, `cn`, CVA where variants are useful, and the Radix wrapper conventions already in the project. CSS custom properties provide the theme. Server-rendered primitives stay server-compatible where they need no local interaction. The tests and sample interactions live on the existing development-only `/design-system` route. [Showcase page](../../src/app/design-system/page.tsx) · [Showcase controls](../../src/app/design-system/showcase.tsx).

## Layout, actions and forms

| Component | Local path and API | Accessibility and usage |
| --- | --- | --- |
| `Container`, `PageContainer`, `Section`, `Stack`, `Cluster`, `ResponsiveGrid` | [Layout primitives](../../src/components/layout/primitives.tsx). Containers offer `standard`, `wide`, `reading`. `PageContainer` adds page spacing. `Section` offers `standard`, `compact`. The grid uses 4/8/12 columns. | Let the shared gutters size content. Use responsive spans for the content hierarchy and `Cluster` for controls that need to wrap. |
| `PageHeader`, `SectionHeader`, `SectionHeading` | [Layout primitives](../../src/components/layout/primitives.tsx) and [shared heading](../../src/components/shared/section-heading.tsx). `PageHeader` supplies an `h1`. `SectionHeader` aliases the existing `SectionHeading`, which defaults to `h2`. All support a description, actions, alignment and an optional eyebrow. | Follow the content heading order. Retain existing heading and CTA labels. |
| `Button` and `buttonVariants` | [Button](../../src/components/ui/button.tsx). `primary`, `default`, `accent`, `secondary`, `outline`, `ghost`, `destructive`, `warm`, `link`, `icon`. Sizes `sm`, `default`, `lg`, `icon`. Supports native props, `fullWidth`, leading/trailing icons, `asChild`, `isLoading` and optional loading text. | Native button for actions, slotted actual link for navigation. Supply `aria-label` for an icon-only action. Busy and disabled actions are disabled natively. A busy or disabled slotted link renders an unavailable button so it cannot navigate. [shadcn Button](https://ui.shadcn.com/docs/components/radix/button). |
| `Input`, `Textarea`, `InputGroup` | [Input](../../src/components/ui/input.tsx), [Field primitives](../../src/components/ui/field.tsx). Supported native types include text/search/number/email/tel/password. Group slots supply a decorative leading icon or labelled interactive trailing control. | Use HTML input type and autocomplete for the task. Provide a persistent label and connect help/error by ID. `aria-invalid` activates the visible error border. [shadcn Input](https://ui.shadcn.com/docs/components/radix/input). |
| `Field`, `Label`, `FieldDescription`, `FieldError`, `OtpInput` | [Field primitives](../../src/components/ui/field.tsx). OTP is a standard text input with numeric keyboard hint and one-time-code autofill. `maxLength` is configurable. | Provide `id` and matching `htmlFor`. Reference visible error text in `aria-describedby`. Single code input permits paste and autofill. Auth flow continues to determine when a code is required and its allowed length. |
| `Select` | [Select](../../src/components/ui/select.tsx). Existing Root/Trigger/Value/Content/Item/Group APIs, positioned menu, scrolling and invalid/disabled styling. | Label the trigger and keep option names meaningful. Radix supplies keyboard behavior. [shadcn Select](https://ui.shadcn.com/docs/components/radix/select). |
| `ComboboxInput`, `ComboboxList`, `ComboboxOption` | [Combobox primitives](../../src/components/ui/combobox.tsx). [LocationAutocomplete](../../src/components/search/location-autocomplete.tsx) uses these slots for grouped and recent results. | `expanded`, `listboxId` and `activeOptionId` bind input state to the popup. The autocomplete owns keyboard selection, query lifecycle, empty messages and focus restoration. [ARIA Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). |
| `Checkbox`, `RadioGroup`, `RadioGroupItem`, `Switch` | [Checkbox](../../src/components/ui/checkbox.tsx), [RadioGroup](../../src/components/ui/radio-group.tsx), [Switch](../../src/components/ui/switch.tsx). Checkbox/radio retain Radix APIs. Switch uses a native labelled checkbox with switch semantics and standard form submission. | Label each choice, group related options and maintain disabled state. Preserve the native input name/value for form data. |
| `Slider` | [Slider](../../src/components/ui/slider.tsx). One or two ordered thumbs, labels via `thumbLabels`, Radix `min`, `max`, `step`, controlled/uncontrolled values and commit callbacks. | Provide a label per thumb, expose the formatted value as text and offer a numeric entry path in production when precise values matter. [Radix Slider](https://www.radix-ui.com/primitives/docs/components/slider). |

## Surfaces, navigation and feedback

| Component | Local path and API | Accessibility and usage |
| --- | --- | --- |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`, `CardMedia` | [Card](../../src/components/ui/card.tsx). Variants `standard`, `outlined`, `elevated`, `interactive`, `image-first`, `compact`, `horizontal`. Media ratios `property`, `editorial`, `hero`, `square`. | Use a real interactive control inside an interactive card. Match section hierarchy with its title. Keep inventory fields in existing domain cards. |
| `MediaFrame` | [Media frame](../../src/components/ui/media-frame.tsx). Uses Next Image, cover/contain, responsive sizes, skeleton and failure state. | Supply informative alt text for a meaningful photograph and a truthful fallback label. Keep protected URLs and access policy at the call site. [Next.js Image](https://nextjs.org/docs/15/app/api-reference/components/image). |
| `Badge` | [Badge](../../src/components/ui/badge.tsx). Existing neutral, brand and statuses plus `featured`, `availability` and `category`. | Use words for status. The host listing supplies conditions and real source fields for verification, sponsorship or availability. |
| `Tabs`, `Breadcrumb`, `Pagination`, `NavigationMenu`, `Separator` | [Tabs](../../src/components/ui/tabs.tsx), [Breadcrumb](../../src/components/ui/breadcrumb.tsx), [Pagination](../../src/components/ui/pagination.tsx), [Navigation menu](../../src/components/ui/navigation-menu.tsx), [Separator](../../src/components/ui/separator.tsx). | Distinguish panel tabs from route links, set current page, provide descriptive navigation names and use decorative separators only for presentation. [Radix Tabs](https://www.radix-ui.com/primitives/docs/components/tabs) · [shadcn Pagination](https://ui.shadcn.com/docs/components/radix/pagination). |
| `DropdownMenu`, `Popover`, `Tooltip` | [Dropdown menu](../../src/components/ui/dropdown-menu.tsx), [Popover](../../src/components/ui/popover.tsx), [Tooltip](../../src/components/ui/tooltip.tsx). Anchored and portal-mounted patterns. | Menus contain actions, popovers hold related content and tooltips give supplemental context for an already named control. [Radix Popover](https://www.radix-ui.com/primitives/docs/components/popover) · [shadcn Tooltip](https://ui.shadcn.com/docs/components/radix/tooltip). |
| `Dialog`, `Sheet`, `Drawer`, `AlertDialog` | [Dialog](../../src/components/ui/dialog.tsx), [Sheet](../../src/components/ui/sheet.tsx), [Drawer](../../src/components/ui/drawer.tsx), [Alert dialog](../../src/components/ui/alert-dialog.tsx). Sheet retains four side variants. Drawer reuses a bottom sheet with safe-area padding. | Provide title, description and visible close or cancel. Let Radix manage focus and Escape. Confirm an irreversible action in `AlertDialog` with an explicit cancel. Drawer uses standard dismissal and scrolling. [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) · [Radix Alert Dialog](https://www.radix-ui.com/primitives/docs/components/alert-dialog) · [shadcn Drawer reference](https://ui.shadcn.com/docs/components/base/drawer). |
| `AccordionItem` | [Accordion](../../src/components/ui/accordion.tsx). Native `details`/`summary` with labelled content and standard open state. | Summary is keyboard operable. Use text for the visible label and keep controls in the content region. [Radix Accordion reference](https://www.radix-ui.com/primitives/docs/components/accordion). |
| `Alert`, `Toast`, `Toaster` | [Alert](../../src/components/ui/alert.tsx), [Toast and Toaster](../../src/components/ui/toast.tsx), [toast hook](../../src/hooks/use-toast.ts). Information, success, warning and error/destructive appearances. | Use an alert or inline error when the relevant action needs an ongoing response. `Toaster` mounts one provider and announcer per surface that uses it. Preserve real outcomes. [shadcn Toast reference](https://ui.shadcn.com/docs/components/base/toast). |
| `Skeleton`, `Spinner`, `LoadingState`, `EmptyState`, `ErrorState` | [Skeleton](../../src/components/ui/skeleton.tsx), [Spinner](../../src/components/ui/spinner.tsx), [Loading state](../../src/components/ui/loading-state.tsx), [skeleton patterns](../../src/components/ui/skeleton-patterns.tsx), [Empty state](../../src/components/ui/empty-state.tsx), [Error state](../../src/components/ui/error-state.tsx). | Place a single status announcement on the containing loading state, reserve card dimensions and offer actions with a real recovery path. Empty and error behavior stay distinct. |

## Usage examples

```tsx
<Section>
  <Container>
    <SectionHeader title="Search listings" />
    <Stack>
      <Field>
        <Label htmlFor="price">Maximum price</Label>
        <Input id="price" name="price" type="number" aria-describedby="price-help" />
        <FieldDescription id="price-help">Enter an amount in rupees.</FieldDescription>
      </Field>
      <Button asChild variant="primary">
        <Link href="/properties">Browse properties</Link>
      </Button>
    </Stack>
  </Container>
</Section>
```

```tsx
<Dialog>
  <DialogTrigger asChild><Button type="button">Open preferences</Button></DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Listing preferences</DialogTitle>
      <DialogDescription>Choose how to display listings.</DialogDescription>
    </DialogHeader>
    <DialogFooter><DialogClose asChild><Button type="button">Done</Button></DialogClose></DialogFooter>
  </DialogContent>
</Dialog>
```

## Dependencies and references

| Added package | Version | Reason |
| --- | --- | --- |
| `@radix-ui/react-popover` | `1.3.1` | Anchoring, collision handling, outside interaction and focus restoration for popovers. |
| `@radix-ui/react-alert-dialog` | `1.2.1` | Confirmation semantics and cancellation focus using the same installed dialog stack. |
| `@radix-ui/react-slider` | `1.6.1` | Accessible one- and two-thumb range interaction with keyboard and pointer behavior. |

The three direct additions were already in the Phase 02 working tree. These primitives follow the existing Radix convention and declare React 19 as a supported peer. Radix uses the upstream MIT license. Existing Tailwind, CVA, Lucide, fonts and the toast hook supply the remaining pieces. [Project manifest](../../package.json) · [Lockfile](../../package-lock.json) · [Radix license](https://github.com/radix-ui/primitives/blob/main/LICENSE) · [Lucide license](https://lucide.dev/license).

| Reference group | Phase 02 use |
| --- | --- |
| shadcn and Radix | Local composable wrappers follow shadcn conventions. Radix supplies keyboard behavior, roles, focus and portal handling. The codebase uses Tailwind 3 and the Radix variants of the documentation. [shadcn component directory](https://ui.shadcn.com/docs/components) · [Radix accessibility](https://www.radix-ui.com/primitives/docs/overview/accessibility). |
| Core catalogs | Origin UI now points to Coss UI. Coss, Untitled UI, Preline and HyperUI served as references for compact controls and state presentation. Tailwind Plus directed the review to its sign-in page. [Coss UI](https://coss.com/ui) · [Untitled UI](https://www.untitledui.com/) · [Preline](https://preline.co/) · [HyperUI](https://www.hyperui.dev/) · [Tailwind Plus](https://tailwindcss.com/plus). |
| Premium catalogs | 21st.dev informed control and panel presentation. The animation catalogs were reviewed for short, purposeful transitions. Property25 implements those interaction states with its existing CSS and Radix primitives. [21st.dev](https://21st.dev/) · [Aceternity](https://ui.aceternity.com/) · [Magic UI](https://magicui.design/) · [React Bits](https://reactbits.dev/) · [Motion Primitives repository](https://github.com/ibelick/motion-primitives) · [Animate UI](https://animate-ui.com/). |
| Product design galleries | Phase 01 recorded broader design references for route-level work. The galleries provide visual references. Local component behavior follows the repository and accessibility references. [Phase 01 component research](06-component-reference-library.md). |
