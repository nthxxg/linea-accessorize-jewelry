

## Fix: Lovable Requires Root-Level Project Files

### The Problem

Lovable expects these critical files at the **project root** (`/`), but they currently live inside `frontend/`:

- `package.json`
- `index.html`
- `vite.config.ts`
- `package-lock.json` (or `bun.lockb`)
- `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, etc.

Since everything is nested under `frontend/`, Lovable cannot find or build your project.

### Solution: Move Frontend Files to the Root

Move all contents of `frontend/` up to the project root so the structure becomes:

```text
/ (project root)
  .lovable/
  backend/
  public/
  src/
  index.html
  package.json
  vite.config.ts
  tailwind.config.ts
  tsconfig.json
  ...
```

### How To Do This (Git/Terminal)

Since Lovable cannot move files between directories, you need to do this locally or via GitHub:

1. **Clone your repo locally** (if not already):
   ```bash
   git clone <your-repo-url>
   cd <your-repo>
   ```

2. **Move everything from `frontend/` to root**:
   ```bash
   # Move all files and folders (including hidden ones like .lovable)
   mv frontend/.lovable .
   mv frontend/src .
   mv frontend/public .
   mv frontend/index.html .
   mv frontend/package.json .
   mv frontend/package-lock.json .
   mv frontend/vite.config.ts .
   mv frontend/tailwind.config.ts .
   mv frontend/tsconfig.json .
   mv frontend/tsconfig.app.json .
   mv frontend/tsconfig.node.json .
   mv frontend/postcss.config.js .
   mv frontend/components.json .
   mv frontend/eslint.config.js .
   mv frontend/vitest.config.ts .
   mv frontend/bun.lockb .
   mv frontend/CLAUDE.md .
   mv frontend/README.md .
   ```

3. **Remove the now-empty `frontend/` folder**:
   ```bash
   rmdir frontend
   ```

4. **Commit and push**:
   ```bash
   git add -A
   git commit -m "Move frontend files to project root for Lovable compatibility"
   git push
   ```

5. **Sync in Lovable** -- go to your project settings, GitHub tab, and pull the latest changes.

### About the Backend Folder

The `backend/` folder can stay where it is -- Lovable only needs the frontend files at the root. Your backend (Express/Prisma) is deployed separately anyway.

### Why This Is the Only Way

Lovable is hardcoded to look for `package.json`, `index.html`, and `vite.config.ts` at the project root. There is no configuration option to point it to a subdirectory. Moving the files is the required fix.

