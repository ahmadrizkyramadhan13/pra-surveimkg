---
name: GeoField Enterprise
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#464554'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#777586'
  outline-variant: '#c7c4d7'
  surface-tint: '#5148d7'
  primary: '#2a14b4'
  on-primary: '#ffffff'
  primary-container: '#4338ca'
  on-primary-container: '#c1beff'
  inverse-primary: '#c3c0ff'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#553300'
  on-tertiary: '#ffffff'
  tertiary-container: '#744800'
  on-tertiary-container: '#ffb759'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e3dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#100069'
  on-primary-fixed-variant: '#372abf'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.05em
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 0.75rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

The design system embodies institutional precision, operational clarity, and scientific integrity tailored for governmental field validation and telemetry operations. It balances the rigor of public sector protocols with the agility of high-density operational cockpits.

### Personality & Tone
- **Authoritative & Reliable:** Structured with clear hierarchies that reflect official standards, chain-of-command workflows, and statutory accountability.
- **Accurate & Real-time:** Emphasizes instant telemetry updates, instrument calibration health, and validation states without visual ambiguity.
- **Clean & Calm:** Minimizes cognitive overload during multi-step procedural checks and high-stakes environmental data auditing.

### Visual Style
A blend of **Modern Enterprise** and **Soft Institutional Layering**. The interface avoids stark flat design by leveraging subtle tinted surfaces, hairline translucent boundaries, micro-pill indicators, and layered card containers. Elevation is communicated through soft, expansive ambient blurs rather than heavy drop shadows, establishing an airy yet systematic workspace.

## Colors

The palette establishes unambiguous state recognition across large datasets, workflow step sequences, and field readiness audits.

### Primary Spectrum (Royal Indigo / Blue)
- Base (`#4338CA`) anchors major navigation points, core CTA buttons, selected card borders, and primary wizard steps.
- Interactive Light (`#EEF2FF`) acts as the resting tinted surface for active states, highlighted list rows, and current operational tags.

### Functional & Semantic Accents
- **Verified / Approved (`#10B981` / `#059669`):** Highlights calibrated instrumentation, completed steps, valid telemetry syncs, and "Siap Berangkat" expedites. Paired with soft green tint surfaces (`#ECFDF5`).
- **Attention / In Review (`#F59E0B`):** Represents drafts, pending coordinator reviews, and incomplete checklist states. Paired with soft amber tints (`#FFFBEB`).
- **Critical / Revision Required (`#EF4444`):** Indicates calibration failure, missing equipment exit permits, drift tolerances exceeded, and expired validation certificates. Paired with red alert surface washes (`#FEF2F2`).
- **Domain Accents:** Deep purple (`#8B5CF6`) denotes atmospheric/upper-air activities, cyan (`#06B6D4`) for maritime/oceanographic tasks, and slate (`#475569`) for terrestrial/seismic scopes.

### Neutrals & Backgrounds
- Canvas Background: Crisp off-white cool tint (`#F8FAFC`).
- Card Surfaces: Solid white (`#FFFFFF`) with subtle outer boundary rings.
- Borders: Soft gray borders (`#E2E8F0`) maintaining 1px crisp separation.
- Text Hierarchy: Primary title slate (`#0F172A`), supporting content (`#475569`), and muted labels (`#94A3B8`).

## Typography

The type hierarchy is configured for rapid optical scanning of tabular data, coordinates, status markers, and official identification codes.

### Hierarchy & Metrics
- **Display & Section Titles:** Tight negative letter-spacing ensures authoritative presence without sprawling horizontally. Used on sign-in landing gates and core module overviews.
- **Headlines:** Medium-to-bold weights distinguish card groups and wizard form sections from nested form inputs.
- **Data & Micro-Labels:** `label-md` and `label-sm` leverage uppercase formatting with slight letter-spacing for standard metadata like station IDs (`WMO ID`), calibration statuses, and protocol codes (`SOP BMKG-04`).
- **Body & Numerical Values:** Coordinates (Latitude/Longitude), instrument serials, and timestamps use regular weights with standard lining figures for clear tabular alignment.

## Layout & Spacing

The layout is built around a responsive split-frame architecture prioritizing workflow efficiency and continuous context.

### Layout Philosophy
- **App Shell Structure:** A persistent fixed-width left navigation rail (240px wide on desktop, collapsible to 72px icon rail on compact screens) provides persistent access to main operational modules.
- **Global Operational Top Bar:** A 64px tall utilities bar houses global registry searches, telemetry connectivity pill beacons, documentation links, and user operational presence.
- **Grid & Content Panes:**
  - **Dashboard:** A 12-column responsive layout. Main activity flows span 8 columns, while diagnostic status sidecars, telemetry health, and procedure steps span the remaining 4 columns.
  - **Wizard & Inspection Workflows:** A centered, constrained 880px to 1040px structural card container designed to focus inspector attention during data entry.
- **Responsive Adaptations:**
  - **Desktop (≥ 1280px):** Two-to-three pane views side-by-side with full-width metadata inspection.
  - **Tablet (768px – 1279px):** Sidecar stacks beneath primary survey cards; 2-column input grids collapse smoothly.
  - **Mobile (< 768px):** Fixed navigation turns into an off-canvas drawer; multi-step wizard pills transition to numbered horizontal scrollers; buttons become full-width bottom pinned actions.

## Elevation & Depth

Visual hierarchy relies on crisp surface layering rather than intense drop shadows to maintain clarity in data-dense layouts.

### Depth Stratification
- **Ground Tier (Canvas):** Layer 0 (`#F8FAFC`), completely non-elevated, providing a cool neutral backdrop for actionable workspaces.
- **Surface Tier (Cards & Panels):** Layer 1 (`#FFFFFF`), outlined with a hairline border (`1px solid #E2E8F0`) and elevated by a subtle ambient shadow: `0 1px 3px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03)`.
- **Card Interactive / Hover Tier:** Lifts slightly with a focused shadow: `0 4px 6px -1px rgba(15, 23, 42, 0.06), 0 10px 20px -3px rgba(15, 23, 42, 0.05)` and dynamic border highlight.
- **Transient Tier (Dropdowns, Floating Modals):** Floats cleanly with high-diffuse spread: `0 12px 28px -4px rgba(15, 23, 42, 0.12), 0 6px 10px -2px rgba(15, 23, 42, 0.05)`.
- **Informative Callouts (Alert Cards):** Outset banners embed a structural 3px left indicator strip to signal warning, error, or operational lock states without relying on shadow elevation.

## Shapes

The design system employs a soft-rounded aesthetic that balances institutional discipline with modern enterprise software ergonomics.

### Curvature Standards
- **Containers & Major Panels:** `rounded-lg` (16px / 1rem) for workflow cards, wizard groups, and modal frames, softening dense layouts.
- **Interactive Controls:** `rounded` (8px / 0.5rem) on form inputs, dropdown selectors, coordinate preview panels, and secondary action buttons.
- **Pills & Status Badges:** Fully rounded capsule format (`9999px` border-radius) reserved for state badges (`Draft`, `Menunggu Validasi`, `Siap Berangkat`, `Lolos`, `Perlu Revisi`), step progress counters, and tag selections.
- **Avatar & Icon Badges:** Rounded square tiles (10px border-radius) or circular encapsulations (`9999px`) provide recognizable visual anchors across telemetry and user profiles.

## Components

### Buttons
- **Primary Actions:** Solid indigo background (`#4338CA`), white bold text, subtle hover lift (`#3730A3`), with an optional trailing chevron or arrow icon. Active state uses an inset ring.
- **Secondary / Supporting:** White surface, border `1px solid #E2E8F0`, dark text (`#1E293B`), hovering to `#F8FAFC`.
- **Destructive / Correction Action:** Solid red (`#DC2626`) for immediate revision requests or emergency stop procedures.
- **Compact Icon Buttons:** 36px or 40px square/circular ghost buttons with neutral icon styling (`#64748B`), brightening on hover (`#0F172A`).

### Status Badges & Pills
- Rendered in full pill radius with medium weight uppercase or title-case text (`label-sm`).
- **Verified / Ready:** Emerald text (`#047857`) on soft emerald background (`#ECFDF5`) with an optional 1px subtle emerald border (`#A7F3D0`).
- **Needs Action / Revision:** Rose text (`#B91C1C`) on soft rose background (`#FEF2F2`) with 1px border (`#FECACA`).
- **Draft / Inactive:** Amber/Brown text (`#B45309`) on amber tint (`#FFFBEB`).
- **Category Tags (Laut, Darat, Udara):** Domain-coded soft pills (e.g., Violet background for Udara, Blue for Laut, Green for Darat).

### Input Fields & Selectors
- Background: Solid white (`#FFFFFF`) or subtle contrast field (`#F8FAFC`).
- Height: 44px standard for optimal touch and cursor ergonomics.
- Border: `1px solid #CBD5E1`.
- States:
  - **Focus:** Crisp royal indigo outline ring (`2px solid #4338CA`) with zero blur halo.
  - **Prefix / Suffix Elements:** Dedicated units (e.g., `° LS`, `° BT`, `WGS 84`) encased in right-aligned muted containers.
  - **Helper & Validation Copy:** Positioned 4px below the input in matching semantic red (`#EF4444`) or muted gray (`#64748B`).

### Workflow & Wizard Steppers
- Multi-step cards grouped inside a shared progress container.
- **Active Step:** Deep indigo badge with clear step title and white bold counter.
- **Completed Step:** Emerald outline or solid emerald circle with white checkmark icon.
- **Upcoming Step:** Muted gray background (`#F1F5F9`) with slate numerals (`#94A3B8`).

### Data & Activity Cards
- Built with a white surface, rounded corner radius (16px), and structured internal divisions.
- **Accent Indicator Bar:** 3px thick left accent edge communicating overall item urgency (Red for revision, Violet for pending validation, Emerald for ready departure, Amber for local draft).
- **Progress Trackers:** Integrated micro-progress bars (6px height) illustrating completed tasks vs. required validations (e.g., "Surat 2/3 · Alat lulus uji 6/7").

### Checklist & Calibration Rows
- Structured dense list rows separated by hairline dividers (`#F1F5F9`).
- Left aligned: Instrument model, serial code, and testing jurisdiction.
- Right aligned: Pill status (`LOLOS`, `GAGAL (DRIFT)`) alongside detailed test certificate download or inspection triggers.