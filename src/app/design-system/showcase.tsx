"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, ChevronDown, Eye, EyeOff, MapPin, Search } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Cluster, Container, PageContainer, PageHeader, ResponsiveGrid, Section, SectionHeader, Stack } from "@/components/layout/primitives";
import { PriceDisplay } from "@/components/property/price-display";
import { LocationAutocomplete } from "@/components/search/location-autocomplete";
import { AccordionItem } from "@/components/ui/accordion";
import { Alert } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field, FieldDescription, FieldError, InputGroup, Label, OtpInput, Textarea } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { MediaFrame } from "@/components/ui/media-frame";
import { NavigationMenu, NavigationMenuLink, NavigationMenuList } from "@/components/ui/navigation-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink } from "@/components/ui/pagination";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "@/hooks/use-toast";
import { BRAND_PALETTE } from "@/lib/constants/design-tokens";
import { formatIndianPrice } from "@/lib/utils/format";

const sections = [
  ["foundation", "Foundation"],
  ["controls", "Buttons and forms"],
  ["surfaces", "Cards and media"],
  ["navigation", "Navigation and overlays"],
  ["feedback", "Feedback"],
] as const;

const palette = [
  { label: "Primary hover", token: "--primary-hover", preview: "bg-primary-hover" },
  { label: "Primary active", token: "--primary-active", preview: "bg-primary-active" },
  { label: "Primary subtle", token: "--primary-subtle", preview: "bg-primary-subtle" },
  { label: "Secondary hover", token: "--secondary-hover", preview: "bg-secondary-hover" },
  { label: "Secondary active", token: "--secondary-active", preview: "bg-secondary-active" },
  { label: "Secondary subtle", token: "--secondary-subtle", preview: "bg-secondary-subtle" },
  { label: "Surface", token: "--surface", preview: "bg-surface" },
  { label: "Muted surface", token: "--surface-muted", preview: "bg-surface-muted" },
  { label: "Muted text", token: "--muted-foreground", preview: "bg-muted-foreground" },
  { label: "Focus ring", token: "--ring", preview: "bg-ring" },
  { label: "Disabled surface", token: "--disabled", preview: "bg-disabled" },
  { label: "Success", token: "--success", preview: "bg-success" },
  { label: "Warning", token: "--warning", preview: "bg-warning" },
  { label: "Destructive", token: "--destructive", preview: "bg-destructive" },
  { label: "Information", token: "--info", preview: "bg-info" },
  { label: "Strong border", token: "--border-strong", preview: "bg-border-strong" },
  { label: "Input border", token: "--input", preview: "bg-input" },
] as const;

const spacing = [
  [4, "w-1"], [8, "w-2"], [12, "w-3"], [16, "w-4"], [20, "w-5"], [24, "w-6"],
  [32, "w-8"], [40, "w-10"], [48, "w-12"], [64, "w-16"], [80, "w-20"], [96, "w-24"],
] as const;

const buttonExamples: readonly { variant: ButtonProps["variant"]; label: string }[] = [
  { variant: "primary", label: "Primary" },
  { variant: "secondary", label: "Secondary" },
  { variant: "outline", label: "Outline" },
  { variant: "ghost", label: "Ghost" },
  { variant: "destructive", label: "Destructive" },
];

function FoundationExamples() {
  return (
    <Section id="foundation" spacing="compact" className="space-y-6">
      <SectionHeader title="Foundation" />
      <ul aria-label="Approved brand colors" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {Object.entries(BRAND_PALETTE).map(([role, { name, hex }]) => (
          <li key={role} className="overflow-hidden rounded-lg border border-border bg-surface">
            <div aria-hidden="true" className="h-20" style={{ backgroundColor: `var(--brand-${role})` }} />
            <div className="border-t border-border px-3 py-2">
              <p className="text-sm font-semibold">{name}</p>
              <p className="font-mono text-xs text-muted-foreground">{hex}</p>
            </div>
          </li>
        ))}
      </ul>
      <h3 className="type-subsection-heading">Semantic colors</h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {palette.map(({ label, token, preview }) => (
          <li key={token} className="overflow-hidden rounded-lg border border-border bg-surface">
            <div aria-hidden="true" className={`h-16 ${preview}`} />
            <div className="border-t border-border px-3 py-2">
              <p className="text-sm font-semibold">{label}</p>
              <p className="break-all font-mono text-xs text-muted-foreground">{token}</p>
            </div>
          </li>
        ))}
      </ul>

      <Card variant="outlined">
        <CardHeader><CardTitle>Typography</CardTitle><CardDescription>Manrope for headings and Inter for reading, controls and prices.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <p className="type-display">Find a place to call home</p>
          <p className="type-page-heading">Homes in your city</p>
          <p className="type-section-heading">Recent listings</p>
          <p className="type-subsection-heading">Property specifications</p>
          <p className="type-card-heading">Price and area</p>
          <p className="type-body-large">Compare location, asking price and available space.</p>
          <p className="type-body">Search by city or locality and refine your results with filters.</p>
          <p className="type-label">Purchase budget</p>
          <p className="type-caption">Price and area examples</p>
          <Separator />
          <Cluster className="gap-6">
            <PriceDisplay size="lg" amountInr={14_250_000} />
            <PriceDisplay size="md" amountInr={48_000} transactionType="RENT" />
          </Cluster>
        </CardContent>
      </Card>

      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <Card variant="outlined">
          <CardHeader><CardTitle>Spacing</CardTitle><CardDescription>Four-pixel increments for consistent alignment.</CardDescription></CardHeader>
          <CardContent className="grid grid-cols-2 gap-x-3 gap-y-2">
            {spacing.map(([px, width]) => (
              <div key={px} className="flex min-w-0 items-center gap-2">
                <span className="w-6 shrink-0 text-xs tabular-nums text-muted-foreground">{px}</span>
                <span aria-hidden="true" className={`h-2 max-w-full rounded-sm bg-secondary ${width}`} />
              </div>
            ))}
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardHeader><CardTitle>Radius and elevation</CardTitle><CardDescription>Use borders for separation and reserve deeper elevation for overlays.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <Cluster>
              {[["6", "rounded-sm"], ["8", "rounded-md"], ["12", "rounded-lg"], ["16", "rounded-xl"], ["20", "rounded-3xl"]].map(([px, radius]) => (
                <span key={px} className={`inline-flex size-10 items-center justify-center border border-border-strong bg-section text-xs tabular-nums ${radius}`}>{px}</span>
              ))}
            </Cluster>
            <Cluster>
              <span className="rounded-md border border-border p-2 text-xs shadow-card">Card</span>
              <span className="rounded-md border border-border p-2 text-xs shadow-dropdown">Menu</span>
              <span className="rounded-md border border-border p-2 text-xs shadow-modal">Dialog</span>
            </Cluster>
          </CardContent>
        </Card>
      </div>
    </Section>
  );
}

function ControlExamples() {
  const [lastAction, setLastAction] = useState("");
  const [location, setLocation] = useState("");
  const [visible, setVisible] = useState(false);
  const [budget, setBudget] = useState([25, 75]);

  return (
    <Section id="controls" className="space-y-6">
      <SectionHeader title="Buttons and forms" description="Try the controls with a pointer or keyboard to inspect their focus, selection and validation states." />
      <Card variant="outlined">
        <CardHeader><CardTitle>Buttons</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <Cluster>
            {buttonExamples.map(({ variant, label }) => (
              <Button key={variant} type="button" variant={variant} onClick={() => setLastAction(label)}>
                {label}
              </Button>
            ))}
            <Button asChild variant="link" trailingIcon={<ArrowDown />}><a href="#form-controls">Form controls</a></Button>
            <Button type="button" variant="icon" aria-label="Preview location action" onClick={() => setLastAction("Location")}><MapPin aria-hidden="true" /></Button>
          </Cluster>
          <Cluster>
            <Button type="button" size="sm" variant="outline" onClick={() => setLastAction("Small")}>Small</Button>
            <Button type="button" size="lg" leadingIcon={<Search />} onClick={() => setLastAction("Large")}>Large</Button>
            <Button type="button" disabled>Disabled</Button>
            <Button type="button" isLoading loadingText="Loading">Load preview</Button>
          </Cluster>
          <p className="min-h-5 text-sm text-muted-foreground" role="status">{lastAction && `${lastAction} button activated`}</p>
        </CardContent>
      </Card>

      <div id="form-controls" className="grid min-w-0 gap-4 xl:grid-cols-2">
        <Card variant="outlined">
          <CardHeader><CardTitle>Input fields</CardTitle></CardHeader>
          <CardContent>
            <Stack>
              <Field>
                <Label htmlFor="preview-location">Location</Label>
                <LocationAutocomplete id="preview-location" label={null} value={location} onChange={setLocation} showRecent={false} />
              </Field>
              <Field>
                <Label htmlFor="preview-name">Listing title</Label>
                <Input id="preview-name" placeholder="e.g. Two-bedroom apartment" />
              </Field>
              <Field>
                <Label htmlFor="preview-email">Email address</Label>
                <Input id="preview-email" type="email" defaultValue="example" aria-invalid="true" aria-describedby="preview-email-error" />
                <FieldError id="preview-email-error">Enter an email address that includes @.</FieldError>
              </Field>
              <Field>
                <Label htmlFor="preview-phone">Mobile number</Label>
                <Input id="preview-phone" type="tel" placeholder="+91" aria-describedby="preview-phone-help" />
                <FieldDescription id="preview-phone-help">Include the country code.</FieldDescription>
              </Field>
              <Field>
                <Label htmlFor="preview-password">Password</Label>
                <InputGroup trailing={
                  <Button variant="icon" type="button" className="size-9" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>
                    {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                }>
                  <Input id="preview-password" type={visible ? "text" : "password"} autoComplete="new-password" />
                </InputGroup>
              </Field>
              <Field>
                <Label htmlFor="preview-code">Verification code</Label>
                <OtpInput id="preview-code" placeholder="6-digit code" />
              </Field>
              <Field>
                <Label htmlFor="preview-note">Notes</Label>
                <Textarea id="preview-note" placeholder="Write a note about the property" />
              </Field>
            </Stack>
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardHeader><CardTitle>Selections</CardTitle></CardHeader>
          <CardContent>
            <Stack>
              <Field>
                <Label htmlFor="preview-kind">Property type</Label>
                <Select defaultValue="apartment">
                  <SelectTrigger id="preview-kind"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="apartment">Apartment</SelectItem>
                    <SelectItem value="villa">Villa</SelectItem>
                    <SelectItem value="plot">Plot</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <Label htmlFor="preview-area">Carpet area (sq. ft.)</Label>
                <Input id="preview-area" type="number" min={0} placeholder="0" />
              </Field>
              <Field>
                <Label htmlFor="preview-disabled">Disabled field</Label>
                <Input id="preview-disabled" disabled value="Select a property type first" readOnly />
              </Field>
              <Separator />
              <Cluster><Checkbox id="preview-photos" /><Label htmlFor="preview-photos">Show listings with photos</Label></Cluster>
              <fieldset className="space-y-2">
                <legend className="type-label pb-2">Transaction</legend>
                <RadioGroup defaultValue="buy" aria-label="Transaction">
                  <Cluster><RadioGroupItem id="preview-buy" value="buy" /><Label htmlFor="preview-buy">Buy</Label></Cluster>
                  <Cluster><RadioGroupItem id="preview-rent" value="rent" /><Label htmlFor="preview-rent">Rent</Label></Cluster>
                </RadioGroup>
              </fieldset>
              <Cluster><Switch id="preview-include-furnished" /><Label htmlFor="preview-include-furnished">Include furnished homes</Label></Cluster>
              <fieldset className="space-y-2">
                <legend className="type-label">Purchase budget</legend>
                <Slider min={10} max={150} step={5} value={budget} onValueChange={setBudget} thumbLabels={["Minimum budget (lakh)", "Maximum budget (lakh)"]} />
                <p className="text-sm tabular-nums text-muted-foreground">
                  {budget.map((lakh) => formatIndianPrice(lakh * 100_000).compactFormatted).join(" to ")}
                </p>
              </fieldset>
            </Stack>
          </CardContent>
        </Card>
      </div>
    </Section>
  );
}

function SurfaceExamples() {
  return (
    <Section id="surfaces" className="space-y-6">
      <SectionHeader title="Cards and media" description="Use one card hierarchy for different content and reserve photo space before the image loads." />
      <ResponsiveGrid className="[&>*]:col-span-4 [&>*:last-child]:col-span-full">
        <Card variant="image-first">
          <MediaFrame src="/images/marketplace-hero.jpg" alt="Contemporary residence surrounded by trees" sizes="(max-width: 639px) 100vw, (max-width: 1023px) 48vw, 560px" />
          <CardHeader><CardTitle>Image-first</CardTitle><CardDescription>Property photo frame · 4:3</CardDescription></CardHeader>
        </Card>
        <Card variant="image-first">
          <MediaFrame alt="Property photographs" fallbackLabel="No photos available" />
          <CardHeader><CardTitle>Unavailable media</CardTitle><CardDescription>Reserve the same space for a missing image.</CardDescription></CardHeader>
        </Card>
        <Card>
          <CardHeader><CardTitle>Standard</CardTitle><CardDescription>Use for information grouped under a title.</CardDescription></CardHeader>
        </Card>
        <Card variant="interactive">
          <CardHeader><CardTitle>Interactive</CardTitle><CardDescription>Use a real link or action inside the card.</CardDescription></CardHeader>
          <CardContent><Button asChild variant="link"><a href="#feedback">View feedback patterns</a></Button></CardContent>
        </Card>
        <Card variant="compact"><p className="type-card-heading">Compact</p><p className="type-caption">Related information in a smaller space.</p></Card>
        <Card variant="elevated"><CardHeader><CardTitle>Elevated</CardTitle><CardDescription>Reserve additional shadow for floating surfaces.</CardDescription></CardHeader></Card>
        <Card variant="horizontal">
          <MediaFrame ratio="editorial" src="/images/marketplace-hero.jpg" alt="Landscaped residential courtyard" sizes="(max-width: 639px) 100vw, 500px" />
          <CardHeader className="justify-center"><CardTitle>Horizontal</CardTitle><CardDescription>Landscape media and details sit side by side when space allows.</CardDescription></CardHeader>
        </Card>
      </ResponsiveGrid>
      <Card variant="outlined">
        <CardHeader><CardTitle>Badge and icon styles</CardTitle><CardDescription>Use status, category and featured styles when the data supports their labels.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <Cluster>
            <Badge variant="outline">Metadata</Badge><Badge variant="success">Success</Badge><Badge variant="warning">Warning</Badge>
            <Badge variant="destructive">Error</Badge><Badge variant="info">Information</Badge><Badge variant="featured">Featured style</Badge>
            <Badge variant="availability">Availability style</Badge><Badge variant="category">Category style</Badge>
          </Cluster>
          <Cluster className="gap-5">
            {[14, 16, 20, 24, 32].map((size) => (
              <div key={size} className="flex flex-col items-center gap-1.5 text-supporting"><MapPin size={size} aria-hidden="true" /><span className="type-caption">{size} px</span></div>
            ))}
          </Cluster>
        </CardContent>
      </Card>
    </Section>
  );
}

function NavigationExamples() {
  const [view, setView] = useState("List view");
  const [page, setPage] = useState(1);

  return (
    <Section id="navigation" className="space-y-6">
      <SectionHeader title="Navigation and overlays" description="Open, dismiss and return to the same trigger. Each overlay has its own accessible title." />
      <Card variant="outlined">
        <CardHeader><CardTitle>Navigation states</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <Breadcrumb>
            <BreadcrumbList><BreadcrumbItem><BreadcrumbLink asChild><Link href="/">Home</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>Design system</BreadcrumbPage></BreadcrumbItem></BreadcrumbList>
          </Breadcrumb>
          <Tabs defaultValue="overview">
            <TabsList aria-label="Property sections"><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="details">Details</TabsTrigger></TabsList>
            <TabsContent value="overview" className="type-body">Use the overview for the information needed to make the first decision.</TabsContent>
            <TabsContent value="details" className="type-body">Place floor plans and specification details in a dedicated panel.</TabsContent>
          </Tabs>
          <AccordionItem label="What is carpet area?">Carpet area describes the usable internal floor area. Display the recorded area basis with every measurement.</AccordionItem>
          <Pagination aria-label="Example pagination" id="example-pagination">
            <PaginationContent>
              {[1, 2, 3].map((number) => (
                <PaginationItem key={number}>
                  <PaginationLink href="#example-pagination" isActive={page === number} aria-label={`Page ${number}`} onClick={(event) => { event.preventDefault(); setPage(number); }}>{number}</PaginationLink>
                </PaginationItem>
              ))}
            </PaginationContent>
          </Pagination>
        </CardContent>
      </Card>
      <Card variant="outlined">
        <CardHeader><CardTitle>Overlay examples</CardTitle></CardHeader>
        <CardContent>
          <TooltipProvider>
            <Cluster>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="outline" trailingIcon={<ChevronDown />}>View options</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem onSelect={() => setView("List view")}>List view</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setView("Grid view")}>Grid view</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Popover>
                <PopoverTrigger asChild><Button variant="outline">Open popover</Button></PopoverTrigger>
                <PopoverContent aria-label="Viewing options"><p className="text-sm">Current view: {view}</p></PopoverContent>
              </Popover>
              <Dialog>
                <DialogTrigger asChild><Button variant="primary">Open dialog</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader className="pr-8"><DialogTitle>Listing preferences</DialogTitle><DialogDescription>Choose how listings appear in the preview.</DialogDescription></DialogHeader>
                  <Cluster><Switch id="dialog-photos" defaultChecked /><Label htmlFor="dialog-photos">Show photos</Label></Cluster>
                  <DialogFooter><DialogClose asChild><Button variant="primary">Done</Button></DialogClose></DialogFooter>
                </DialogContent>
              </Dialog>
              <Drawer>
                <DrawerTrigger asChild><Button variant="outline">Open drawer</Button></DrawerTrigger>
                <DrawerContent>
                  <DrawerHeader className="pr-8"><DrawerTitle>Preview filters</DrawerTitle><DrawerDescription>The drawer fits narrow viewports and scrolls when needed.</DrawerDescription></DrawerHeader>
                  <Field className="mt-4 max-w-md"><Label htmlFor="drawer-location">Search area</Label><Input id="drawer-location" placeholder="City or locality" /></Field>
                  <DrawerFooter className="mt-4"><DrawerClose asChild><Button variant="primary">Close filters</Button></DrawerClose></DrawerFooter>
                </DrawerContent>
              </Drawer>
              <AlertDialog>
                <AlertDialogTrigger asChild><Button variant="outline">Reset preview</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogTitle>Reset the selected view?</AlertDialogTitle>
                  <AlertDialogDescription>This resets the local preview to list view.</AlertDialogDescription>
                  <DialogFooter>
                    <AlertDialogCancel asChild><Button variant="outline">Cancel</Button></AlertDialogCancel>
                    <AlertDialogAction asChild><Button variant="destructive" onClick={() => setView("List view")}>Reset view</Button></AlertDialogAction>
                  </DialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Tooltip>
                <TooltipTrigger asChild><Button variant="icon" aria-label="Show current view" onClick={() => toast({ title: view })}><Eye aria-hidden="true" /></Button></TooltipTrigger>
                <TooltipContent>Show current view</TooltipContent>
              </Tooltip>
            </Cluster>
          </TooltipProvider>
          <p role="status" className="mt-4 text-sm text-muted-foreground">Selected preview: {view}</p>
        </CardContent>
      </Card>
    </Section>
  );
}

function FeedbackExamples() {
  return (
    <Section id="feedback" className="space-y-6">
      <SectionHeader title="Feedback" description="Make progress, empty results and recoverable errors distinct." />
      <Alert title="Information" tone="info">Saved searches and recent searches use different account settings.</Alert>
      <Alert title="Warning" tone="warning">Check the selected range before applying your filters.</Alert>
      <Cluster>
        <Spinner /><span className="text-sm text-muted-foreground">Loading preview</span>
        <Button type="button" variant="outline" onClick={() => toast({ title: "Design system notification", description: "This preview shows how feedback will appear.", variant: "info" })}>Show notification</Button>
      </Cluster>
      <LoadingState label="Example property loading state" cardCount={2} />
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <EmptyState title="No matching properties" description="Try widening your budget or choosing a nearby locality." actions={<Button asChild variant="outline"><Link href="/properties">Browse properties</Link></Button>} />
        <ErrorState title="Property results could not load" description="Retry when the connection is available." onRetry={() => toast({ title: "Retry action preview", description: "The retry button is connected to the preview." })} />
      </div>
    </Section>
  );
}

export function DesignSystemShowcase() {
  return (
    <main className="property25-theme min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <Container width="wide" className="flex min-h-16 flex-wrap items-center justify-between gap-2 py-2">
          <BrandLogo variant="header" />
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="compact"><Link href="/design-system/showroom">Component Showroom</Link></Button>
            <Button asChild variant="ghost" trailingIcon={<ArrowUpRight />}><Link href="/">Public site</Link></Button>
          </div>
        </Container>
      </header>
      <div className="border-b border-border bg-section">
        <PageContainer width="wide">
          <PageHeader title="Design system" description="Property25’s approved colors, shared controls and responsive layouts." />
        </PageContainer>
      </div>
      <Container width="wide" className="grid min-w-0 gap-3 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
        <aside className="min-w-0 pt-6 lg:sticky lg:top-4 lg:self-start">
          <NavigationMenu aria-label="Design system sections">
            <NavigationMenuList className="lg:flex-col lg:items-start">
              {sections.map(([id, label]) => <li key={id}><NavigationMenuLink href={`#${id}`}>{label}</NavigationMenuLink></li>)}
            </NavigationMenuList>
          </NavigationMenu>
        </aside>
        <div className="min-w-0 divide-y divide-border">
          <FoundationExamples />
          <ControlExamples />
          <SurfaceExamples />
          <NavigationExamples />
          <FeedbackExamples />
        </div>
      </Container>
      <Toaster />
    </main>
  );
}
