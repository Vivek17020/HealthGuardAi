# HealthGuard AI - Deployment Guide

## 🚀 Quick Deploy

Click the **Publish** button in Lovable to deploy your app instantly.

---

## 📋 Pre-Deployment Checklist

### Required Steps
- [ ] Review and test all Responsible AI safeguards
- [ ] Verify emergency contact numbers are correct for target regions
- [ ] Test consent flow and disclaimer visibility
- [ ] Confirm Supabase edge functions are deployed
- [ ] Review RLS policies on all database tables

### Recommended Steps
- [ ] Test on multiple devices and browsers
- [ ] Verify voice input works across supported languages
- [ ] Check performance on slow network connections
- [ ] Review error monitoring is capturing issues correctly

---

## ⚙️ Environment Configuration

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | ✅ | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | ✅ | Supabase anon/public key |
| `VITE_ENVIRONMENT` | ❌ | `development`, `staging`, or `production` |
| `VITE_APP_VERSION` | ❌ | App version for tracking |
| `VITE_ENABLE_ANALYTICS` | ❌ | Enable analytics (`true`/`false`) |
| `VITE_ENABLE_ERROR_MONITORING` | ❌ | Enable error monitoring (`true`/`false`) |
| `VITE_ENABLE_VOICE_INPUT` | ❌ | Enable voice features (`true`/`false`) |
| `VITE_MAINTENANCE_MODE` | ❌ | Show maintenance page (`true`/`false`) |
| `VITE_DEBUG_MODE` | ❌ | Enable debug logging (`true`/`false`) |

### Feature Flags

Control features without code changes:

```bash
# Enable analytics
VITE_ENABLE_ANALYTICS=true

# Disable voice input
VITE_ENABLE_VOICE_INPUT=false

# Enable maintenance mode
VITE_MAINTENANCE_MODE=true
```

---

## 🏗️ Build Commands

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

### Type Checking
```bash
npm run typecheck
```

### Linting
```bash
npm run lint
```

---

## 📁 Project Structure

```
src/
├── components/
│   ├── responsible-ai/     # AI safety components
│   │   ├── MedicalDisclaimer.tsx
│   │   ├── EmergencyEscalation.tsx
│   │   ├── BiasAwareNotice.tsx
│   │   ├── AILimitationsNotice.tsx
│   │   └── ConsentBanner.tsx
│   ├── ui/                 # Shadcn UI components
│   ├── ErrorBoundary.tsx   # Error handling
│   └── MaintenanceMode.tsx # Maintenance page
├── config/
│   └── env.ts              # Environment configuration
├── constants/
│   └── responsibleAI.ts    # AI safety constants
├── hooks/
│   └── useResponsibleAIConsent.ts
├── lib/
│   ├── errorMonitoring.ts  # Error tracking
│   ├── performance.ts      # Performance utils
│   └── lazyLoad.tsx        # Code splitting
├── pages/                  # Route pages
└── services/               # API services

supabase/
├── functions/              # Edge functions
│   ├── triage/            # Symptom triage AI
│   ├── health-tips/       # Health recommendations
│   └── text-to-speech/    # Voice synthesis
└── migrations/            # Database migrations
```

---

## 🔒 Security Considerations

### API Keys & Secrets
- **NEVER** commit private API keys to the codebase
- Use Lovable Cloud secrets for sensitive data
- Only publishable/anon keys should be in `.env`

### Responsible AI
- All AI responses include appropriate disclaimers
- Emergency escalation is always visible
- No diagnostic claims are made by the AI
- Consent is required before using health features

### Data Privacy
- Implement proper RLS policies
- Minimize data collection
- Follow HIPAA/GDPR guidelines as applicable

---

## 📊 Monitoring

### Error Tracking
The app includes built-in error monitoring:
- Global error handlers
- Unhandled promise rejection tracking
- Performance monitoring (LCP, FID, CLS)
- Session-based error rate limiting

### Performance Metrics
Web Vitals are automatically tracked:
- **LCP** - Largest Contentful Paint
- **FID** - First Input Delay  
- **CLS** - Cumulative Layout Shift

---

## 🌍 Deployment Environments

### Staging
```bash
VITE_ENVIRONMENT=staging
VITE_DEBUG_MODE=true
VITE_ENABLE_ANALYTICS=false
```

### Production
```bash
VITE_ENVIRONMENT=production
VITE_DEBUG_MODE=false
VITE_ENABLE_ANALYTICS=true
VITE_ENABLE_ERROR_MONITORING=true
```

---

## 🆘 Troubleshooting

### Build Fails
1. Check all dependencies are installed: `npm install`
2. Verify TypeScript types: `npm run typecheck`
3. Check for ESLint errors: `npm run lint`

### Edge Functions Not Working
1. Verify Supabase connection is active
2. Check secrets are configured in Lovable Cloud
3. Review function logs in Supabase dashboard

### Maintenance Mode
To enable maintenance mode without code changes:
```bash
VITE_MAINTENANCE_MODE=true
```

---

## 📚 Resources

- [Lovable Documentation](https://docs.lovable.dev)
- [Supabase Documentation](https://supabase.com/docs)
- [Vite Documentation](https://vitejs.dev)
