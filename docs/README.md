# Documentation

| Section | Read it to learn |
|---|---|
| [Requirements](requirements/README.md) | What the system must do, what is built and what is missing |
| [Architecture](architecture/README.md) | How the parts work together |
| [Database](database/README.md) | The tables and how they are connected |
| [API](api-specification/README.md) | How to open Swagger, get a token and use Postman |
| [Commit messages](conventional-commits.md) | How to write commit messages in this project |

## Diagrams

| Diagrams | Page |
|---|---|
| Business use cases | [business-use-cases.md](requirements/business-use-cases.md) |
| System use cases | [system-use-cases.md](requirements/system-use-cases.md) |
| Activity diagrams | [Processes](requirements/README.md#diagrams) |
| Sequence diagrams | [sequences/](architecture/sequences/README.md) |
| Database overview | [Database](database/README.md) |

The PlantUML sources are in `diagrams/`. After a change, run `plantuml -tsvg docs/diagrams/*.puml`.

The test plan, test cases, bug reports and automated tests are in [linea-qa-portfolio](https://github.com/nthxxg/linea-qa-portfolio).
