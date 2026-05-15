# Auth UI — React

A modern, brand-consistent authentication page built with React + CSS Modules.

## Quick Start

```bash
# 1. Copy your logo to:
cp your-logo.png src/assets/logo.png

# 2. Install deps (already done if you ran npm create vite)
npm install

# 3. Run
npm run dev
```

## Folder Structure

```
src/
├── assets/
│   └── logo.png               ← Drop your logo here
│
├── components/
│   ├── ui/                    ← Pure reusable atoms
│   │   ├── Button.jsx / .module.css
│   │   ├── Input.jsx  / .module.css
│   │   └── Divider.jsx / .module.css
│   │
│   ├── auth/                  ← Domain-specific auth UI
│   │   ├── BrandPanel.jsx     ← Left side: logo, headline, stats
│   │   ├── AuthCard.jsx       ← Right side: form container
│   │   ├── AuthTabs.jsx       ← Sign in / Sign up tab switcher
│   │   ├── LoginForm.jsx      ← Login form
│   │   ├── SignupForm.jsx     ← Sign up form
│   │   └── SocialLogin.jsx   ← Google OAuth button
│   │
│   └── layout/
│       └── AuthLayout.jsx     ← Two-column shell
│
├── features/
│   └── auth/
│       ├── hooks/
│       │   ├── useLogin.js    ← Login state + submit
│       │   └── useSignup.js   ← Signup state + submit
│       └── validation/
│           └── authSchemas.js ← Validation rules (swap for Zod/Yup)
│
├── pages/
│   └── LoginPage.jsx          ← Thin page, just composes components
│
├── styles/
│   ├── tokens.css             ← Brand colors, fonts, spacing
│   └── global.css             ← Resets + body styles
│
└── App.jsx / main.jsx
```

## Connecting to Your API

Replace the simulated delays in the hooks with real calls:

```js
// src/features/auth/hooks/useLogin.js
import { authApi } from '../../../services/authApi';

// Replace:
await new Promise(r => setTimeout(r, 1200));

// With:
await authApi.login({ email: values.email, password: values.password });
```

## Customising Brand Colors

All colors live in `src/styles/tokens.css`:

```css
--brand-blue:   #1A56A0;   /* Change to your blue */
--brand-gold:   #F5A623;   /* Change to your gold */
```

## Adding a Router

```bash
npm install react-router-dom
```

Then wrap `<App>` with `<BrowserRouter>` and add routes for `/login`, `/signup`, `/forgot-password`.
