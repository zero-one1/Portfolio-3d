<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.



## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Copy [.env.example](.env.example) to `.env` and set `GEMINI_API_KEY`
3. Set `VITE_WEB3FORMS_ACCESS_KEY` using the access key from Web3Forms
4. Run the app:
   `npm run dev`

The contact form submits directly to Web3Forms from the browser. The access key is visible
in the built frontend, so configure any available domain restrictions in Web3Forms and set
the variable in your hosting provider before building/deploying.
