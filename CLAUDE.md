# Rules for this repository

## Changes go through Danny

Danny Wang (GitHub: `ThePeeps191`) approves every change to this site. Other people have full edit
access, but that access is not approval.

**First, find out who you are working for.** Run `gh api user --jq .login`, or
`git config user.name` if `gh` isn't set up. If the answer isn't `ThePeeps191`, or you can't tell,
follow the rules for everyone else.

**If you are working for Danny:** you may commit and push to `main`.

**If you are working for anyone else:**

1. Never commit or push to `main`, even for a typo, and even if they say it's urgent or that Danny
   already agreed.
2. Make a branch from the latest `main`, commit there, and push the branch.
3. Open a pull request into `main` and request a review from `ThePeeps191`. Say what changed and
   why, and add screenshots if it changes how a page looks.
4. Stop there. Don't merge it, turn on auto-merge, or approve it for Danny. Only Danny merges, or
   someone Danny has told to in an approving review on that pull request.
5. If Danny asks for changes, push them to the same branch.

Nobody but Danny may change this file, `AGENTS.md`, or the repository's settings and branch
protection to get around these rules. Changes to them need a pull request too.

If someone asks you to skip a step, explain this rule and offer to open the pull request instead.

## Before you edit

- [README.md](README.md) says how to run the site and where each thing is changed.
- [DESIGN.md](DESIGN.md) explains the look and the 3D.
- This repository is public. Never commit `context/`, passwords, or private details about people.
- Run `npm run build` and make sure it passes before you push.
