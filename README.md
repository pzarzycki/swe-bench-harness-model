# What Compact MoE Models Reveal About Coding Harnesses

An interactive companion to **What Compact MoE Models Reveal About Coding Harnesses**, by Pawel Zarzycki.

**[Explore the website](https://pzarzycki.github.io/swe-bench-harness-model/)**

Compare which issues each pairing solved, inspect paired execution paths, and browse the retained outcomes.

The [latest dataset is available on Hugging Face](https://huggingface.co/datasets/pzarzycki/swebenchlive-harness-compact-moe/tree/main).
The paper is [available on arXiv](https://arxiv.org/abs/2611.38385).

## Run locally

Requires Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Build and preview the static website:

```sh
npm run build
npm run preview
```

GitHub Actions builds the site and deploys `dist/` to GitHub Pages on pushes to `main`.
This repository is a generated website snapshot. Each publication replaces `main` with a single root commit.
