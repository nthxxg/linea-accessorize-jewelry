# Commit messages

This project follows [Conventional Commits](https://www.conventionalcommits.org/).

```
type(scope): description

optional body

optional footer
```

- Start the description with a lowercase verb: `add`, `fix`, `remove`. No full stop at the end.
- One commit does one thing. If the description needs "and also", split the commit.
- Use the body to explain why, when the description is not enough.

## Types

| Type | Use it for |
|---|---|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `style` | Formatting, no change in logic |
| `refactor` | Restructured code with the same behaviour |
| `perf` | Better performance |
| `test` | Tests |
| `build` | Dependencies and build tools |
| `ci` | GitHub Actions |
| `chore` | Other maintenance |
| `revert` | Undo a commit |

## Scopes

The scope is optional. Common ones are `frontend`, `backend`, `prisma`, `auth`, `cart` and `ui`.

## Examples

```
feat(backend): add supplier endpoints
fix(cart): prevent duplicate items when a product is added twice
docs: update the local setup steps
```

A change that breaks existing behaviour needs a footer:

```
feat(auth): change the access token format

BREAKING CHANGE: all users must sign in again.
```

To close a GitHub issue when the commit reaches `main`, add `Closes #12` to the footer.
