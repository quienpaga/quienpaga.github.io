# Letras e íconos de la calculadora

Se guardan aquí para que la página no pida nada a otros sitios (ni Google Fonts ni un CDN). Bajados el 14-dic-2026, en versión recortada al alfabeto latino.

| Archivo | Qué es | Bytes | Licencia |
|---|---|---|---|
| `bricolage-grotesque.woff2` | Bricolage Grotesque, variable de 600 a 800 (títulos y cifras grandes) | 41.248 | SIL Open Font License 1.1 (`OFL-bricolagegrotesque.txt`) |
| `work-sans.woff2` | Work Sans, variable de 400 a 700 (texto) | 50.316 | SIL Open Font License 1.1 (`OFL-worksans.txt`) |
| `space-mono-400.woff2` | Space Mono normal (cifras de la factura, rótulos) | 16.520 | SIL Open Font License 1.1 (`OFL-spacemono.txt`) |
| `space-mono-700.woff2` | Space Mono negrilla | 16.724 | SIL Open Font License 1.1 (`OFL-spacemono.txt`) |
| `material-symbols.woff2` | Material Symbols Outlined, recortada a 39 íconos (15-dic) | 17.268 | Apache License 2.0 (Google) |

Los 39 íconos: account_balance, add, apartment, badge, bed, check, close, confirmation_number, content_copy, delivery_dining, description, diamond, directions_car, download, electric_bike, engineering, expand_more, family_restroom, health_and_safety, image, info, laptop_mac, link, liquor, local_gas_station, local_shipping, payments, person, pets, public, receipt_long, request_quote, school, share, smartphone, smoking_rooms, sports_bar, storefront, two_wheeler. Para usar uno nuevo hay que volver a bajar el recorte con ese nombre agregado; si no, sale el nombre en letras.

`../estilo.css` se arma con Tailwind CSS 3.4.19 y @tailwindcss/forms (licencia MIT; el aviso va dentro del archivo) a partir de `../estilo/entrada.css` y `../estilo/tailwind.config.js`. Tailwind no se guarda en la carpeta: solo hace falta para rehacer `estilo.css` (`npm i -D tailwindcss@3.4.19 @tailwindcss/forms` en una carpeta aparte y el comando que dice `tailwind.config.js`).

## Emojis 3D (`../emoji/`)

40 emojis de Fluent Emoji 3D de Microsoft (github.com/microsoft/fluentui-emoji, carpeta `assets/<nombre>/3D/`), bajados el 15-dic-2026 en dos tandas de 20 (629.613 y 676.726 bytes en PNG) y pasados a WebP de 128 × 128, calidad 86 (66.988 y 68.254 bytes). Licencia MIT: `../emoji/LICENSE-fluentui-emoji.txt`. Son: admission_tickets, automobile, baby_bottle, balance_scale, ballot_box_with_ballot, bank, bed, beer_mug, bicycle, briefcase, bus, bust_in_silhouette, chart_decreasing, chart_increasing, cigarette, classical_building, coin, cup_with_straw, delivery_truck, dog_face, fuel_pump, gem_stone, globe_showing_americas, graduation_cap, hammer_and_wrench, hourglass_not_done, laptop, mobile_phone, money_bag, motorcycle, office_building, package, page_facing_up, receipt, shopping_cart, slot_machine, spiral_calendar, stethoscope, television, tumbler_glass. Para uno nuevo hay que bajarlo de la misma carpeta y convertirlo igual.
