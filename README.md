# Cuarenta

App de RH para empresas en México, enfocada en pasar de 48 a 40 horas semanales entre 2026 y 2030.

| Pantalla | Qué resuelve |
|---|---|
| **Jornada** | Quién rebasa el límite de cada año, cuánto cuesta y qué reorganizar por área. Plan con IA opcional. |
| **Registro** | Entrada, salida y descansos con hora del servidor. Historial inalterable, correcciones trazables y exportación CSV, JSON y PDF. |
| **Personas** | Perfil por empleado, alta pegando una lista de Excel e invitación por enlace. |
| **Talento** | Matriz 9 box que cruza desempeño, potencial y sobrecarga. |

Next.js, Supabase, Vercel y DeepSeek. El porqué de cada función está en [docs/benchmark.md](docs/benchmark.md).

## Correr en local

```bash
cp .env.example .env.local   # completa los valores
npm install && npm run dev
npm test
```

El esquema está en `supabase/migrations`. La app usa solo la llave publicable: los permisos viven en RLS y funciones de Postgres. Sin `DEEPSEEK_API_KEY` todo funciona, excepto los planes con IA.

## Reglas legales

Están en `src/lib/jornada.ts`, tomadas de la [LFT](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf) (arts. 59, 61, 66, 68, 69, 132 XXXIV, 178) y las [disposiciones de la STPS del 16-12-2026](https://dof.gob.mx/nota_detalle.php?codigo=5807804&fecha=16/12/2026).

Criterios y límites conocidos:

- El valor de la hora se estima como salario mensual ÷ 30 ÷ horas diarias del turno. No sustituye a la nómina.
- Las horas extra se calculan contra el límite semanal. No se detecta por separado el tope de 4 horas extra diarias en un máximo de 4 días.
- La semana que cruza de año usa el límite del año nuevo.
- La prima dominical y el pago por trabajar en día de descanso no se incluyen en el costo.
- Las cuentas nuevas no verifican el correo. Para recuperar contraseñas hay que conectar un SMTP propio en Supabase.
- El empleador debe entregar su aviso de privacidad antes de usar el registro.
