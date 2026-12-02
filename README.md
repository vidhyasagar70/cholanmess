# Nellai Kari Virundhu

Restaurant website and ERP demo built with Next.js.

## Run locally

Use Node.js 20.9 or newer, then run:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the customer-facing site. The ERP demo is available at [http://localhost:3000/erp/login](http://localhost:3000/erp/login).

To verify a production build locally:

```bash
npm run build
npm run start
```

## Deploy to Vercel

Before deploying from Git, commit and push the application files; Vercel can only deploy files available in the connected repository. Import this repository into Vercel. If importing a parent repository that contains this app in a subdirectory, set **Root Directory** to `my-app`; otherwise use the directory containing this `package.json`.
1. Select **Next.js** as the framework preset.
2. Use the default install and build commands (`npm install` and `npm run build`, or `npm ci` and `npm run build`). No environment variables are required for the current demo.
3. Deploy and check the customer home page, `/erp/login`, and `/customer/signin`.

Vercel's Next.js integration handles routing and production hosting; no `vercel.json` or static-export setting is needed.

## Demo data and limitations

This is a browser-only demo: application data, accounts, and sign-in state are stored in that browser's local storage. Changes do not sync between different visitors or devices, and clearing browser storage resets the local demo state. Demo credentials are provided by the sign-in screens.

Do not use this demo for real customer data, real authentication, payments, or restaurant operations. A production multi-user deployment needs server-side authentication and a shared persistent database.
