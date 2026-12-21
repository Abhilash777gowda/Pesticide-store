# KrishiCare

A mobile-first, three-language crop directory and shop pickup application. Farmers can look up a crop and a problem, browse reviewed products, calculate spray volumes, and prepare a WhatsApp inquiry. The English owner dashboard manages stock, label information and shop details.

**Release status** — The supplied formulations are reference data. The source has no product registration numbers, label colours, retail stock, brands or prices. The importer creates private drafts. You must verify products and configure the shop before selling. The application does not automatically query the government register or guarantee legal status.

## Local setup

Use Node.js 22.14 or newer and npm. Extract the archive first. Run these commands in the directory containing `package.json`.

```sh
npm install
npm run dev
```

Open [localhost](http://localhost:3000). No database is required for preview. Use the language dropdown in the header. Try **Paddy (Rice) → Blast & Sheath Blight**, search for **mulberry** or **silk**, and visit [the owner dashboard](http://localhost:3000/admin).

Local preview reads `src/data/indian_crops_pesticides_master.json`. The dataset is not certified by this project. Unverified numeric rates and PHIs stay out of public instructions. The preview shows unverified candidates for discussion, with the original values available in the product editor. Santhosh is the default shop owner. Pickup requests and calculator questions open WhatsApp at **+91 99640 08251**. Prices, the separate voice phone number, licence details and missing label data start blank. Preview inquiries request verification only. No test buyer details are saved as Supabase inquiries.

The demo dashboard runs on loopback hosts without database keys. Changes persist in that browser under `preview-v1`. Clear that site's storage to reset. The pickup list stores product IDs, pack sizes, quantities, crop IDs and issue IDs. The farmer's personal details are not persisted there. Demo edits do not transfer to the live database. Use only non-sensitive test data in the demo.

## Adding crops, diseases and pesticides

Open **/admin** and sign in, or use **Open demo dashboard** on localhost. The overview has shortcuts for adding each type of entry.

1. Choose **Add crop**, enter the crop name, category and description, then upload a picture or paste an HTTPS image URL. Preview the picture before saving.
2. Choose **Add issue**, describe the symptoms, add a reference photo and select the relevant crop. For an existing issue, edit its crop selection. A custom issue photo takes precedence over the reference gallery and is shared across the crops linked to that issue. Use separate issues when symptoms differ by crop.
3. Choose **Add product**, enter the bottle and pack details, a short description and a product photo. Find the crop and issue pairs and select the applicable ones. Save the draft, then follow the label review steps below before publishing.
4. To update a photo, open **Edit**, then **Replace photo** or **Remove** and save. Removing a custom issue photo restores the built-in examples when available. Use only photos you own or have permission to publish.

Uploads use browser IndexedDB in local demo mode and the Supabase `catalog` bucket on a connected shop. Photos supplied by URL stay on the original host. Avoid temporary or private links.

### Crop Doctor and pack photographs

Every built-in crop and issue pair has a self-contained guide in English, Kannada and Hindi. The guide combines observations and first actions from `src/data/field-guides.json` with causes and prevention from `src/data/crop-care.json`. Narrow claims and cases needing different management have additional cautions in `src/data/target-limits.json`. Match the exact crop, issue ID, English names and issue type. Keep the reference documents in the data for periodic review. Farmers can read the whole guide without opening a document.

Treatment examples cover 58 of 70 pairs. A grouped issue does not imply that every pest in its title has the same treatment. Follow only the named target, stage and permitted use on the current registered label. Some cases call for nonchemical management. Never turn a seed, soil, granule or tuber amount into a foliar spray. Recheck the current label, state restrictions and relevant crop board guidance before relying on any reference.

The Products page includes a searchable identification gallery. It is separate from the verified retail catalog. Example photographs do not grant registration, activate a stock listing or enter a pickup list. Uploaded inventory photos take priority. To maintain examples, match the exact formulation to a pack in `src/data/pack-examples.json`. Record the approved image source and page in `scripts/pack-sources.json`. Check reproduction permissions for shop use and replace examples with your own pack photos when possible. Never substitute a different concentration, strain or formulation type.

Run `npm run photos:packs` to prepare local thumbnails. The production build does this automatically. The build script uses only the bundled list, resizes to at most 480 pixels, stores WebP images in `public/pack-examples` and records source credits in `src/data/pack-cache.json`. An unavailable image leaves the written formulation and instructions usable. For offline previews, keep both the generated images and their index. The deployment check runs only on main pushes for this shop and reads public guide pages and photos.

### Disease and pest reference photos

Open **Crop Doctor** or a crop page and tap a picture for a larger view. Each caption identifies the pictured example within its group. Check the photo credits for the source and licence. The reference gallery in `src/data/issue-photos.json` covers 68 of the 70 built-in crop and issue combinations, including the four mulberry issues. Jute seedling blight and sugarcane root rot and wilt use written identification guides. Online images require connectivity and are loaded on demand from external hosts. If a host blocks loading, the captions and on-site field guidance remain available. Photo attribution is collected at `/photo-credits`. These examples alone cannot identify a condition or establish that a treatment is registered.

For rural connections, run `npm run photos:cache` once with internet access before building. The command saves thumbnails to `public/reference` and writes `src/data/issue-cache.json`. Keep both together in your deployment. Review the cached images and credit links before publishing. Unavailable files retain online links. The larger viewer tries the original and falls back to the thumbnail. Use `npm run photos:cache -- --refresh` to check for updated pictures. The command reads only the bundled reference list.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/app` | App Router storefront, dynamic detail routes, calculator, safety guide and admin |
| `src/components` | Public components, cart, calculator and owner forms |
| `src/lib/master.ts` | Zod source validation, stable IDs and normalized crop-specific uses |
| `src/lib/sericulture.ts` | Separate mulberry supplement with translated leaf signs and feeding precautions |
| `src/types/agro.ts` | Domain models, use matching, restricted-use and availability checks |
| `src/locales` | English, Hindi and Kannada interface dictionaries |
| `src/data` | Original JSON, translation maps and separate review-only alternatives |
| `public/crops` | Locally served illustrative crop photos in WebP |
| `supabase/schema.sql` | Tables, foreign keys, RLS, RPCs and public image bucket |
| `scripts/seed.ts` | Dry run and transactional Supabase import |
| `tests` | Data, calculator, PostgreSQL and browser checks |

Routes include `/`, `/crops`, `/crops/paddy-rice`, `/crops/mulberry`, `/products`, `/products/carbendazim-46-27-sc`, `/calculator`, `/safety` and `/admin`. A live product URL only resolves once the product has been reviewed.

## Environment

Copy `.env.local.example` to `.env.local`. Leave both Supabase public values empty for local fallback. A partial configuration fails closed. A live database error never switches the site to preview inventory.

| Variable | Set it to |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon or publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only secret for the trusted seed process. Keep it off the browser and the Vercel application |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Optional fallback Indian mobile number including country code, e.g. `91` followed by 10 digits |
| `NEXT_PUBLIC_SITE_URL` | Optional production HTTPS origin |
| `NEXT_PUBLIC_DEMO_ADMIN` | Set to `false` to disable preview editing |

The saved shop WhatsApp number takes precedence. With no valid number the drawer can copy an inquiry and the calculator explains that contact details are missing. No message is sent automatically.

## Supabase setup

**Upgrading an existing KrishiCare shop** — Back up the database, then rerun the updated `supabase/schema.sql` before deploying this version. It adds crop and product descriptions, updates the product save function and fills in blank owner and WhatsApp fields. Existing non-empty contact details are preserved. Check **Shop settings** to confirm Santhosh and **919964008251**. No reseed is needed for this update.

1. Create a project and open the SQL Editor. Run all of `supabase/schema.sql` as the project owner. It targets a new database with Supabase Auth and Storage schemas. Back up existing projects and review any schema differences first. Reapplying the file is supported on this schema. It is not a migration from an unrelated schema.
2. In Authentication, disable public signup if you only need owner accounts. Create an email/password user and copy their UUID. Use the SQL Editor to add the UUID to the private allowlist. Replace the placeholder before running this.

```sql
insert into private.shop_admins(user_id)
values ('REPLACE_WITH_AUTH_USER_UUID'::uuid)
on conflict do nothing;
```

3. In the Supabase SQL Editor, run `supabase/catalog-seed.sql` as project owner after the schema. This option needs no service key. Regenerate the SQL after changing the bundled catalog with `npx tsx scripts/seed.ts --sql`. Alternatively, put the project URL and service role key in the local environment and seed from a trusted terminal.

```sh
npx tsx scripts/seed.ts --dry-run
npx tsx scripts/seed.ts
```

4. Remove the service role secret from the runtime environment once finished. Add the two public Supabase values and restart the app. Sign in at `/admin`. An ordinary authenticated account cannot write the catalog or read buyer details. To revoke access, delete the corresponding row in `private.shop_admins` and revoke that account's sessions.
5. Fill in **Shop settings** with the real shop name, owner, valid retail licence, GSTIN, phone, WhatsApp mobile, address, opening hours and HTTPS maps link. Verify the header, footer and contact destinations.
6. In **Inventory**, open **Edit**. Enter the actual bottle name, manufacturer, CIBRC registration, toxicity colour, pack, price and availability. Select only registered crop and target combinations. Enter exact use-specific label directions and PHI. A blank PHI means unknown, never zero. Each pack may be its own SKU. Only use comma-separated sizes if all share a price.
7. Check the publication box only after confirming the current registration, approved uses, applicable restrictions and label details. The review expires after 90 days as an application precaution. Recheck immediately on any change in approval or restrictions. Mark banned products as blocked. The registered label and applicable rules take precedence. The dashboard never determines certification from a chemical name.
8. Test with the public storefront in a private window. Verify that a draft cannot be found, an out-of-stock or restricted bottle cannot be reserved, and a reviewed item offers the correct approved crop. For public launch, check the local translations with a qualified regional adviser.

### Database and storage behavior

The 31 source records remain unchanged. The additional mulberry entry produces 32 crops, 60 distinct issues, 70 crop–issue matches, 65 formulation records and 108 mappings. There are 14 supplied PHI values. The pasted alternative was shorter. Selected conflicting or additional claims are retained in `src/data/alternate-review.json` for manual reconciliation and never imported. The grouped gram entry and grouped grain entry remain grouped. Do not extrapolate a grouped claim to every constituent crop or pest. Split the entries in the editor before publishing when necessary.

Deduplication uses stable IDs, with a validation error on conflicting values for the same use. The seed runs in one database transaction. Re-running it leaves existing inventory and settings intact and only attaches use mappings to newly inserted products. A seed rerun can restore a deleted source crop, issue or pair. Use a migration for deliberate updates to existing mappings. No inquiries or buyer identities are fabricated.

The public catalog uses anonymous reads, even when an owner signs in. A separate authenticated Supabase client loads drafts and owner data. RLS protects catalog writes with `is_shop_admin()`. Product and issue forms use transactional functions. Anonymous inquiries permit inserts only for a visible, in-stock, unrestricted mapped item. Each pickup line becomes a separate inquiry when the WhatsApp handoff starts. This records intent and cannot confirm that the message was sent. Stock is not deducted automatically. Confirm pickup manually. The calculator opens a quantity question only.

For production, review retention of inquiry data, monitor abuse and configure appropriate API limits on the Supabase endpoint. Direct anonymous inserts are enabled by design. Client validation and Vercel traffic controls alone cannot prevent direct requests to the data API. Keep the service key private. Use only public catalog imagery in the `catalog` bucket. The browser accepts JPEG, PNG and WebP files up to 12 MiB. It resizes photos to at most 1,200 pixels on the long side and saves WebP files up to 2 MiB. Replacing an image does not delete the old object. Remove unused media through Storage after checking references.

## Sericulture and safety

Mulberry has leaf spot, powdery mildew, rust and tukra, a pink mealybug problem. Symptoms are identification clues, not a diagnosis. No chemical recommendation or silkworm feeding interval was inferred from a food crop. Do not feed suspect or spray-exposed leaves to silkworms. Ask the local sericulture officer to verify the exact treatment and feeding interval. The generated crop images are illustrative and do not diagnose disease.

The calculator uses the user-entered formulated product rate and label water volume, with 1 acre equal to 0.40468564224 hectares. For a per-hectare rate, concentration equals product rate divided by litres per hectare. For a per-litre rate the entered rate is already the concentration. Partial tanks are charged only for the water in that fill. No default agricultural dose is supplied. Do not use this tool for fumigation, restricted products, seed or soil treatments, or rates expressed as active ingredient.

Reference links for manual checks

- [PPQS and CIB&RC registered products](https://ppqs.gov.in/divisions/cib-rc/registered-products)
- [PPQS restrictions and bans](https://ppqs.gov.in/sites/default/files/list_of_pesticides_which_are_banned_refused_registration_and_restricted_in_use_0.pdf) — dated reference. Check newer orders and local restrictions before each publication.
- [Central Silk Board mulberry guidance](https://silks.csb.gov.in/pune/wp-content/themes/Common_District/dpm-frame.html)
- [TNAU mulberry leaf symptoms](https://www.agritech.tnau.ac.in/sericulture/disese%20mgt_mulberry.html) and [TNAU pink mealybug symptoms](https://www.agritech.tnau.ac.in/sericulture/pest%20mgt_mulberry.html)
- [Tea Board hazard markings](https://www.teaboard.gov.in/pdf/PPC_Version_17_July_2025_pdf6934.pdf#page=40)
- [Government guidance on protective clothing](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2146917&lang=2&reg=48)
- [AIIMS National Poisons Information Centre](https://www.aiims.edu/index.php/en/npic_intro)

## Checks and deployment

The distribution targets Next.js 16 and React 19. The development workspace had no npm registry connection. The offline smoke build used cached Next.js 14.2.11 and React 18.3.1. These older versions are excluded from the release manifest. Do not deploy the old test runtime. Run a clean install on a connected machine, review the resolved versions, and commit the generated lockfile before releasing. The included CI workflow runs the following checks with no real shop credentials.

```sh
npm install
npm run typecheck
npm test
npm run build
npm run start -- --hostname 127.0.0.1
```

In another terminal with the fallback server on port 3000, run the browser smoke test.

```sh
npx playwright install chromium
npm run test:browser
```

The database suite uses an embedded PostgreSQL engine with Auth and Storage stubs. It exercises policies, duplicate seeding, positive and negative inquiry cases and review invalidation. Test live Supabase authentication and uploads separately in staging.

1. Push the source to a private Git repository without local secrets, build output or dependencies. Import it in [Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) as a Next.js project using Node 22 or a compatible current LTS.
2. Set the public environment variables independently for Preview and Production. Use a staging database for previews. Disable demo editing. Keep the service role key on the seed machine.
3. Configure the Auth site URL for the deployed domain. Run the schema and seed once per environment. Redeploy after changing public build variables.
4. Verify the live shop settings, licensing, reviews, public RLS, image uploads and WhatsApp destination in staging. Check the latest restrictions and obtain local sign-off before connecting a production domain.

Further reading includes [Supabase RLS](https://supabase.com/docs/guides/database/secure-data), [Storage policies](https://supabase.com/docs/guides/storage/security/access-control), [Next.js support policy](https://nextjs.org/support-policy) and [Vercel environment variables](https://vercel.com/docs/environment-variables).
