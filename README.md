<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/770fe404-4c1f-4379-8ceb-cff3614a018e

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key.
   - Or set `ANTHROPIC_API_KEY` to use Claude instead.
   - Optionally set `CLAUDE_MODEL` to the Claude model you want (default: `claude-3.5`).
3. Run the app:
   `npm run dev`

> Claude API is a paid service from Anthropic. You need an Anthropic API key and usage is billed by Anthropic according to your account plan.
