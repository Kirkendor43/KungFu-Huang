# Uploading KungFu Huang to GitHub

Suggested repository name: `kungfu-huang`. Keep it separate from the Orbit Browser repository.

## Option 1: GitHub website

1. Sign in to the desired GitHub account.
2. Create a **new** repository called `kungfu-huang`. Start as private if you need to review publication rights first.
3. Extract the ZIP package. Open the extracted folder and upload its **contents**, rather than the ZIP or the enclosing folder.
4. Commit the uploaded files on the `main` branch. The repository root must contain `index.html`, `src/`, `assets/`, and `screenshots/`.
5. Confirm that GitHub renders the README and its screenshot images. To share the code publicly, deliberately change repository visibility after the rights review.

## Option 2: Git command line

From the extracted project directory, after creating an empty repository on GitHub:

```sh
git init
git add .
git commit -m "Initial commit: KungFu Huang v1.2"
git branch -M main
git remote add origin https://github.com/Kirkendor43/kungfu-huang.git
git push -u origin main
```

Replace the owner/repository if needed. GitHub may require credential-manager authentication. Do not include passwords or access tokens in these commands or repository files. Configure a GitHub-provided no-reply commit email before committing if you want to hide your personal email.

## Enable browser play with GitHub Pages

When you are ready for public hosting and your account/repository supports Pages:

1. In the new repository, open **Settings**, then **Pages**.
2. Select branch-based deployment as the source.
3. Choose branch `main` and directory `/(root)`, then save.
4. Wait for publishing to finish and open the site address displayed in Pages settings.

Example expected address (only after successful deployment): `https://kirkendor43.github.io/kungfu-huang/`.

GitHub documentation: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

The ZIP does not publish or create a repository automatically.
