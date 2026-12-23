# Medir campañas (influencers y links con UTM)

Cómo saber cuánta gente trajo un link de campaña, cuántas cuentas creó y cuántas
terminaron pagando.

## El recorrido

1. **Link de la campaña.** Cualquier URL de `miprecio.app` con `utm_*` sirve.
   Para influencers hay links cortos que se pueden decir en voz alta:
   - `miprecio.app/dani`: una lista fija de nombres. Se agregan en
     `INFLUENCER_SLUGS` (`web_app/src/lib/campaign.ts`) **y** en el bloque
     `location ~* ^/dani/?$` de `.fly/nginx.conf`.
   - `miprecio.app/i/<nombre>`: genérico, para cualquier nombre sin tocar código.

   Los dos redirigen (302) a
   `/?utm_source=instagram&utm_medium=influencer&utm_campaign=<nombre>`.
2. **Visita.** Umami cuenta la página vista con sus UTM (reporte *UTM*).
3. **El navegador recuerda la campaña** 30 días en `localStorage`
   (`miprecio.campaign`). Cuenta la primera que trajo a la persona: un link
   posterior no la reemplaza.
4. **Eventos en Umami**, con `utm_*` como datos del evento:
   - `Clicked Signup CTA`: tocó «Armá tu lista gratis». `place` dice cuál de los
     botones: `nav`, `hero`, `pricing` o `final`.
   - `Viewed Landing Section`: llegó a esa parte de la landing (`section`:
     `funciones`, `precios` o `faq`), una vez por visita a la página.
   - `Completed Signup`: creó su negocio (no se cuenta un login, ni sumarse a un
     equipo por invitación). Hasta el 22/12/2026 nunca se mandó: el panel leía
     `new_tenant` y la respuesta llega en camelCase (`newTenant`). Las altas
     anteriores sólo se ven en `tenants.signup_utm_*`.
5. **El negocio guarda de dónde vino**: `tenants.signup_utm_source`, `_medium`,
   `_campaign` y `_content`. Se escriben una sola vez, al crearlo.

Para distinguir piezas (historia, reel, bio), agregá `utm_content` al link largo:
`miprecio.app/?utm_source=instagram&utm_medium=influencer&utm_campaign=dani&utm_content=historia`.

## Altas y pagos por campaña (base de prod)

```sql
SELECT signup_utm_campaign AS campania,
       COUNT(*) AS altas,
       SUM(billing_status = 'active') AS pagando
FROM tenants
WHERE signup_utm_campaign IS NOT NULL
GROUP BY signup_utm_campaign;
```

## Lo que no medimos nosotros

El alcance en Instagram (impresiones, reproducciones, toques en el sticker) sólo
lo ve la influencer: pedile capturas de sus estadísticas.
