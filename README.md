<div align="center">
  <img src="public/mark.svg" width="96" height="96" alt="KrishiCare logo">

  # KrishiCare

  **A multilingual crop-care and pesticide-store platform for modern Indian agriculture**

  [![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
  [![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
  [![Languages](https://img.shields.io/badge/Languages-English%20%7C%20ಕನ್ನಡ%20%7C%20हिन्दी-orange)](#-multilingual-support)

  <p>
    <a href="#-quick-start">Quick Start</a>
    ·
    <a href="#-features">Features</a>
    ·
    <a href="#-documentation">Documentation</a>
  </p>
</div>

---

<p align="center">
  <img src="public/farm.webp" alt="KrishiCare agriculture platform" width="100%">
</p>

<div align="center">

| | | | |
| :---: | :---: | :---: | :---: |
| <img src="public/crops/paddy_rice.webp" width="180" alt="Paddy"><br><strong>Paddy</strong> | <img src="public/crops/mulberry.webp" width="180" alt="Mulberry"><br><strong>Mulberry</strong> | <img src="public/crops/tomato.webp" width="180" alt="Tomato"><br><strong>Tomato</strong> | <img src="public/crops/cotton.webp" width="180" alt="Cotton"><br><strong>Cotton</strong> |

</div>

## 🌾 About the Project

**KrishiCare** helps farmers identify crop problems, explore verified product listings, calculate spray quantities, and prepare WhatsApp pickup inquiries. It includes a practical owner dashboard for managing crops, issues, products, inventory, shop information, and multilingual content.

The application is designed for mobile-first use and supports **English, Kannada, and Hindi**.

> [!IMPORTANT]
> This project provides agricultural reference material, not a substitute for a certified agronomist or current product label. Publish only registrations and uses verified against the CIB&RC/PPQS register and the applicable state and crop rules.

---

## ✨ Features

| Feature | Description |
| --- | --- |
| 🌱 **Crop Doctor** | Browse crops and disease or pest symptoms with translated field guides. |
| 🧪 **Product Catalog** | Search formulations, pack sizes, availability, target crops, and product details. |
| 🧮 **Spray Calculator** | Calculate tank quantities from label-specific user-entered rates. |
| 💬 **WhatsApp Pickup** | Build and copy a pickup request or open it directly in WhatsApp. |
| 🔐 **Owner Dashboard** | Manage shop details, inventory, crops, issues, products, photos, and inquiries. |
| 🌐 **3 Languages** | Full interface support in English, Kannada, and Hindi. |
| 🖼️ **Offline-Ready Images** | Cache and reuse bundled crop and reference photographs. |
| 🛡️ **Safety Guidance** | Protective equipment, poison support, restrictions, and responsible-use references. |

---

## 🧭 Application Routes

| Route | Purpose |
| --- | --- |
| `/` | Crop Doctor and crop-issue discovery |
| `/crops` | Complete crop directory |
| `/crops/[crop_id]` | Crop-specific symptoms and field guides |
| `/products` | Searchable product and pack directory |
| `/products/[id]` | Product details and mapped crop uses |
| `/calculator` | Spray and tank-dose calculator |
| `/safety` | Pesticide safety and emergency guidance |
| `/admin` | Owner and catalog administration |
| `/photo-credits` | Reference image attribution |

---

## 🛠️ Tech Stack

- **Framework:** Next.js 16 App Router
- **UI:** React 19, TypeScript, Tailwind CSS
- **Database:** Supabase Postgres
- **Authentication:** Supabase Auth
- **Storage:** Supabase Storage
- **Validation:** Zod
- **Icons:** Lucide React
- **Testing:** Node test runner, TypeScript, PGlite, Playwright

---

## 🚀 Quick Start

### Requirements

- Node.js **22.14 or newer**
- npm
- A modern browser

### Local preview

```bash
git clone https://github.com/Abhilash777gowda/Pesticide-store.git
cd Pesticide-store
npm install
npm run dev
```

Open **http://localhost:3000**.

Local preview uses bundled catalog data and browser storage. No Supabase credentials are required. The demo owner dashboard is available at **http://localhost:3000/admin** on localhost.

Try:

- **Paddy (Rice) → Blast & Sheath Blight**
- Search for **mulberry** or **silk**
- Open the spray calculator
- Add items and create a WhatsApp pickup request

---

## ⚙️ Environment Variables

Copy the example file:

```bash
cp .env.local.example .env.local
```

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public/anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used by trusted seed scripts |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Fallback WhatsApp number in international format |
| `NEXT_PUBLIC_SITE_URL` | Optional public HTTPS site URL |
| `NEXT_PUBLIC_DEMO_ADMIN` | Set to `false` to disable local demo editing |

Leave both public Supabase values empty for an entirely local preview.

> [!WARNING]
> Never expose `SUPABASE_SERVICE_ROLE_KEY` in browser code or commit it to Git.

---

## 🗄️ Supabase Setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` followed by `supabase/sync.sql` in the Supabase SQL Editor.
3. Create an owner account in Supabase Auth.
4. Add the account UUID to `private.shop_admins`:

   ```sql
   insert into private.shop_admins(user_id)
   values ('REPLACE_WITH_AUTH_USER_UUID'::uuid)
   on conflict do nothing;
   ```

5. Load the bundled catalog:

   ```bash
   npm run seed -- --dry-run
   npm run seed
   ```

   Alternatively, run `supabase/catalog-seed.sql` and then `supabase/guide-seed.sql` in the SQL Editor.

6. Add the public Supabase variables to `.env.local`.
7. Restart the app and sign in through `/admin`.

The database is protected with Row Level Security. Public users can read visible inventory and submit permitted pickup inquiries; catalog administration requires an authorized shop owner.

See `supabase/schema.sql` and `supabase/sync.sql` for the database configuration.

**Upgrading an existing shop** — Back up the project first. If descriptions or the public contact email are missing, apply the current `supabase/schema.sql`. Run `supabase/sync.sql` and then `supabase/guide-seed.sql` before deploying this version. This adds the current guides to existing pairs, leaving owner changes, inventory, access and inquiries intact. Do not rerun the base catalog import to update an existing shop.

### Automatic updates

The connected shop saves directly to Supabase. Current shop details, crops, issue descriptions, product details, price, inventory, dosage and waiting periods are read together using `read_catalog()`. The guides table holds localized field information, photos and reference pack details per crop and issue. Uploaded pictures use Supabase Storage. Bundled thumbnails, illustrations and external image references keep their existing hosts. Preview JSON is only used in local mode and for imports.

A successful transaction advances `catalog_revision`. Only this counter is added to the Realtime publication. Open storefronts fetch an updated anonymous snapshot when it changes. Visible tabs also check the counter every 20 seconds and when connectivity or focus returns. Editing forms keep their current choices until the owner finishes. No redeploy is required for catalog edits.

Use **Admin → Inventory → Edit** to complete the pack and registration details and verify the label for every mapped use. Select the 90-day publication checkbox and save to list a verified product. Saving a draft or marking a product banned keeps it private. A stock toggle alone does not publish a draft.

---

## 🌐 Multilingual Support

The interface and bundled field guides support:

- **English**
- **ಕನ್ನಡ — Kannada**
- **हिन्दी — Hindi**

Translations are maintained in `src/locales/`.

---

## 🧪 Available Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Next.js development server |
| `npm run build` | Generate pack assets and create a production build |
| `npm start` | Start the production server |
| `npm run typecheck` | Run the TypeScript checker |
| `npm test` | Run unit and database tests |
| `npm run test:browser` | Run Playwright browser smoke tests |
| `npm run seed` | Seed a configured Supabase database |
| `npm run photos:cache` | Download and cache bundled reference photos |
| `npm run photos:packs` | Generate local product-pack thumbnails |

---

## ✅ Validation

Run the core checks before deployment:

```bash
npm run typecheck
npm test
npm run build
```

For browser testing:

```bash
npx playwright install chromium
npm run test:browser
```

Before production, separately verify live Supabase authentication, Storage uploads, RLS policies, shop settings, and WhatsApp destinations in a staging environment.

---

## 📁 Project Structure

```text
src/
├── app/          # Next.js App Router pages and routes
├── components/   # Storefront, admin, calculator, and catalog UI
├── lib/          # Catalog, database, field-guide, and photo logic
├── locales/      # English, Kannada, and Hindi translations
├── data/         # Crop, issue, product, guide, and reference datasets
└── types/        # Shared domain types

supabase/
├── schema.sql
├── sync.sql
├── catalog-seed.sql
└── guide-seed.sql

scripts/          # Seeding and image-cache utilities
tests/            # Unit, database, guide, reference, and browser tests
public/           # Brand, crop, and generated public assets
```

---

## 🛡️ Safety and Responsible Use

KrishiCare includes safety guidance and restricted-use safeguards, but final decisions must follow:

- The current registered product label
- CIB&RC/PPQS registration and restrictions
- State and crop-specific rules
- Manufacturer and safety instructions
- Qualified local agricultural or sericulture advice

Never estimate a dose, classify a product, or publish a registration claim from this software alone. Blank values mean unknown—not zero.

For official references:

- [CIB&RC Registered Products](https://ppqs.gov.in/divisions/cib-rc/registered-products)
- [PPQS Pesticide Bans and Restrictions](https://ppqs.gov.in/sites/default/files/list_of_pesticides_which_are_banned_refused_registration_and_restricted_in_use_0.pdf)
- [Central Silk Board — Mulberry guidance](https://silks.csb.gov.in/pune/wp-content/themes/Common_District/dpm-frame.html)
- [National Poisons Information Centre](https://www.aiims.edu/index.php/en/npic_intro)

---

## ☁️ Deployment

The app is ready for deployment to Vercel or another Node.js hosting platform.

1. Build on Node.js 22 or a compatible current LTS release.
2. Configure public and server environment variables in the hosting dashboard.
3. Run the Supabase schema and seed scripts in the target environment.
4. Set the Auth site URL to the deployed domain.
5. Disable demo editing in production.
6. Verify the catalog, shop information, uploads, RLS, and WhatsApp destination.

```bash
npm install
npm run build
npm start
```

Keep the service-role key only on trusted seed machines or server-side tooling.

---

## 📸 Image and Data Credits

Bundled crop and issue photographs are illustrative and may require review before public use. Attribution and source information are maintained in:

- `public/`
- `src/data/issue-photos.json`
- `src/data/pack-examples.json`
- `/photo-credits`

For licensed or hosted images, verify reproduction rights and source terms before publishing.

---

## 📄 License

A license has not yet been specified for this repository. Add an appropriate `LICENSE` file before distributing, commercializing, or accepting external contributions.

---

<div align="center">
  <strong>KrishiCare — Practical crop care, informed pickup, and responsible pesticide use.</strong>
</div>
