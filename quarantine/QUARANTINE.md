# Quarantine — files carrying a Grok label

Moved here on Everett's instruction, 2026-10-04, to be gone through by him
personally. Nothing was edited, re-encoded or deleted. Each file is
byte-identical to the original; only its location changed. This folder is
outside `public/`, so none of it is served.

## Why these files

Each of the 33 files contains an embedded content-credentials block
naming **Grok Imagine** (organization **SpaceXAI**) as the generator. The
signature on that block is `Self-signed ephemeral certificate (Content
Authenticity SDK) -- LOCAL USE ONLY`, issued by `c2pa-ephemeral-ca.local`
and written by the open-source `c2pa-rs` library. A block like that proves
nothing about where an image came from: whichever tool stamped it chose the
name. Everett states these were made with Gemini. This file records that
statement; it does not verify it. No Gemini or Google marker exists inside
any of them.

## What changes while they are here

13 of the 33 are shown on the site. Until they are put back or
replaced, those spots render empty: the Sheath page (product videos and
images, patent figures), the Stardust page (micro-node matrix) and the Studio
command bay (install image). The other 20 are not used anywhere.

## Used by the site (13)

| Original path | Type | Bytes | SHA-256 (first 16) | Referenced by |
|---|---|---|---|---|
| `public/media/sheath/patent/a1_dim_highway_neck.jpg` | image | 177,956 | `258efc03fe89f4dd` | `HOLDING_POINT.md`, `src/lib/sheath/architecture.ts` |
| `public/media/sheath/patent/a1_dim_parasitic_p3.jpg` | image | 229,937 | `0940cbd5df8b8d58` | `HOLDING_POINT.md`, `src/lib/sheath/architecture.ts` |
| `public/media/sheath/patent/a1_dim_side_profile.jpg` | image | 190,158 | `ca9c0cf91e88a070` | `src/lib/sheath/architecture.ts` |
| `public/media/sheath/patent/a1_dim_stardust_p4.jpg` | image | 195,209 | `a6dc6079016fd6a8` | `HOLDING_POINT.md`, `src/lib/sheath/architecture.ts` |
| `public/media/sheath/patent/a1_dim_strict_collar.jpg` | image | 201,316 | `f605189ca7611cee` | `HOLDING_POINT.md`, `src/lib/sheath/architecture.ts` |
| `public/media/sheath/patent/a1_front_drop_collar.jpg` | image | 200,299 | `bdc022636a6d7397` | `HOLDING_POINT.md`, `src/lib/sheath/architecture.ts` |
| `public/media/sheath/product/connector.jpg` | image | 515,208 | `31c15236b9d37f27` | `src/lib/sheath/architecture.ts` |
| `public/media/sheath/product/formation.mp4` | video | 8,908,160 | `919ce7372f113206` | `src/lib/sheath/architecture.ts` |
| `public/media/sheath/product/full-engage.mp4` | video | 12,897,038 | `ecd33b717b803fe1` | `src/lib/sheath/architecture.ts` |
| `public/media/sheath/product/install.jpg` | image | 457,883 | `6322a8ab61eae1eb` | `src/components/studio/bay-command.tsx`, `src/lib/sheath/architecture.ts` |
| `public/media/sheath/product/neural-mesh.mp4` | video | 12,336,445 | `7c158a1860f6aeb7` | `src/lib/sheath/architecture.ts` |
| `public/media/sheath/product/stardust_vision.jpg` | image | 311,799 | `55798368b5cbcc8b` | `src/lib/sheath/architecture.ts` |
| `public/media/stardust/micro-node-matrix.jpg` | image | 829,383 | `6c93b04034c33105` | `src/routes/stardust.tsx` |

## Not used anywhere (20)

| Original path | Type | Bytes | SHA-256 (first 16) | Referenced by |
|---|---|---|---|---|
| `artifacts/imagine_images/1xLSC.jpg` | image | 177,956 | `258efc03fe89f4dd` | — |
| `artifacts/imagine_images/4XGrj.jpg` | image | 228,157 | `18156826bfbbe9ac` | — |
| `artifacts/imagine_images/8TrNz.jpg` | image | 180,562 | `233f3df285a587f0` | — |
| `artifacts/imagine_images/BzQOi.jpg` | image | 311,799 | `55798368b5cbcc8b` | — |
| `artifacts/imagine_images/GmJMb.jpg` | image | 229,937 | `0940cbd5df8b8d58` | — |
| `artifacts/imagine_images/IT4qu.jpg` | image | 207,197 | `5428b4de71542771` | — |
| `artifacts/imagine_images/P9ph2.jpg` | image | 195,209 | `a6dc6079016fd6a8` | — |
| `artifacts/imagine_images/PqCzy.jpg` | image | 218,663 | `c91190fd004183cd` | — |
| `artifacts/imagine_images/Ui6pg.jpg` | image | 202,002 | `1c2892c5af8643f9` | — |
| `artifacts/imagine_images/UzYAh.jpg` | image | 166,757 | `5b58f45a11d958f0` | — |
| `artifacts/imagine_images/ZOAYt.jpg` | image | 200,299 | `bdc022636a6d7397` | — |
| `artifacts/imagine_images/bcgoK.jpg` | image | 180,867 | `1927ea5c816f47b3` | — |
| `artifacts/imagine_images/cdhm2.jpg` | image | 194,598 | `2f2036c87a6b3486` | — |
| `artifacts/imagine_images/gjMl2.jpg` | image | 201,316 | `f605189ca7611cee` | — |
| `artifacts/imagine_images/msuUT.jpg` | image | 171,972 | `1d57aa39a08921a3` | — |
| `artifacts/imagine_images/qg0yi.jpg` | image | 199,939 | `080d47889b4a2e40` | — |
| `artifacts/imagine_images/sjTfd.jpg` | image | 190,158 | `ca9c0cf91e88a070` | — |
| `artifacts/imagine_images/sokgl.jpg` | image | 227,285 | `a36c5f29e76aa194` | — |
| `attachments/NECKSHEATHINSTALL.jpg` | image | 457,883 | `6322a8ab61eae1eb` | — |
| `attachments/NECLSHLONHG.jpg` | image | 515,208 | `31c15236b9d37f27` | — |

## Put a file back

From the repository root, one file:

    git mv quarantine/public/media/sheath/product/install.jpg public/media/sheath/product/install.jpg

Everything back at once:

    cd quarantine && find . -type f ! -name QUARANTINE.md | while read f; do mkdir -p "../$(dirname "$f")"; git mv "$f" "../$f"; done

## Delete a file for good

    git rm quarantine/<path>

The originals also stay in git history.
