# Agent Rules — MoneyAdvisor Demo

## Deployment Policy
- **Do NOT enable Vercel GitHub auto-deployment** (do not connect the GitHub repository to Vercel for automatic builds/deploys).
- **Always trigger deployments explicitly via the Vercel CLI (`vercel --prod`) after every PR merge** into `main`.
- Verify unit tests (`npm test`) and the production build (`npm run build`) succeed before deploying.
