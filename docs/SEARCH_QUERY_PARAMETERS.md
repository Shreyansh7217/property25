# Search Query Parameters Specification (`/properties` & `/api/search/properties`)

| Parameter | Type / Format | Example | Notes |
| --- | --- | --- | --- |
| `purpose` | `"buy" \| "rent" \| "lease"` | `purpose=buy` | Transaction scope |
| `category` | Category slug `[a-z0-9-]+` | `category=residential` | Primary taxonomy category |
| `type` / `types` | Type slug / CSV slugs | `type=apartment` | Subtype(s) within category |
| `region` | SearchRegion slug | `region=delhi-ncr` | Expands across constituent NCR cities |
| `city` | City name or slug or alias | `city=gurugram` | Alias-resolved against PostgreSQL `LocationAlias` |
| `localities` | CSV locality names | `localities=Sector 54,DLF Phase 4` | Validated against selected `city` |
| `q` | Plain text (<= 120 chars) | `q=Golf Course` | Title, locality, project, RERA, reference match |
| `minPrice`, `maxPrice` | Non-negative numbers (INR) | `minPrice=10000000&maxPrice=25000000` | `maxPrice >= minPrice` enforced |
| `bhk` | CSV integers `0..10` (`0` = `1 RK`) | `bhk=2,3` | Stripped automatically on Plots/PG/Commercial |
| `areaMetric` | `"carpet" \| "built_up" \| "super_built_up" \| "plot"` | `areaMetric=carpet` | Selects PostgreSQL area column |
| `areaUnit` | `"SQFT" \| "SQYD" \| "SQMT" \| "ACRE"` | `areaUnit=SQYD` | Normalized to Sq. Ft. server-side |
| `minArea`, `maxArea` | Positive numbers | `minArea=200&maxArea=500` | Normalized by `areaUnit` |
| `furnishing` | CSV enum (`UNFURNISHED`, `SEMI_FURNISHED`, `FULLY_FURNISHED`) | `furnishing=fully_furnished` | Lowercased in canonical URLs |
| `possession` | CSV enum (`READY_TO_MOVE`, `UNDER_CONSTRUCTION`, `NEW_LAUNCH`) | `possession=ready_to_move` | Respective availability filter |
| `availableFrom` | `YYYY-MM-DD` | `availableFrom=2026-12-01` | Filters rentals/PG available on or before date |
| `age` | CSV (`NEW`, `0_5`, `5_10`, `10_PLUS`) | `age=0_5` | Construction age range |
| `floor` | CSV (`GROUND`, `LOW`, `MID`, `HIGH`, `TOP`) | `floor=mid,high` | Story/top floor comparisons |
| `bathrooms`, `parkingSpaces` | Minimum integer count | `bathrooms=2` | Non-plot types |
| `facing` | CSV 8 cardinal/intercardinal values | `facing=east,north_east` | Orientation filter |
| `ownershipType` | `FREEHOLD \| LEASEHOLD \| COOPERATIVE \| POWER_OF_ATTORNEY` | `ownershipType=freehold` | Buy scope |
| `depositMax` | Non-negative INR | `depositMax=100000` | Rent / Lease / PG |
| `roadWidthMinFt` | Positive feet | `roadWidthMinFt=40` | Plot/Land only |
| `pgGender`, `pgSharing`, `foodIncluded`, `acAvailable`, `wifiAvailable` | PG occupancy/facility filters | `pgGender=girls&foodIncluded=true` | PG / Co-living only |
| `workstationsMin`, `cabinsMin` | Commercial minimums | `workstationsMin=25` | Commercial / Coworking |
| `amenities` | CSV uppercase amenity codes | `amenities=POWER_BACKUP,CCTV_SECURITY` | All selected amenities required (`AND`) |
| `postedBy` | CSV (`OWNER`, `BROKER`, `BUILDER`) | `postedBy=owner,builder` | Lister attribution |
| `verifiedOnly`, `featuredOnly`, `hasPhotos`, `hasVideos` | `"true"` | `verifiedOnly=true` | Only genuine DB flags/media |
| `recentlyPostedDays` | `7 \| 30 \| 90` | `recentlyPostedDays=30` | Published recency |
| `dyn_<fieldKey>` | Value or CSV | `dyn_pet_friendly=true` | Whitelisted filterable `PropertyTypeField` keys |
| `bounds` | `minLat,minLng,maxLat,maxLng` | `bounds=28.4,77.0,28.5,77.15` | Geo prep contract for Phase 14 |
| `sort` | `relevance \| newest \| price_asc \| price_desc \| area_desc \| area_asc` | `sort=price_asc` | Whitelisted server sorting |
| `page`, `pageSize` | Positive ints (`pageSize <= 40`) | `page=1&pageSize=12` | Deterministic `id` tie-broken pagination |
