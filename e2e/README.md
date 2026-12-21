Browser verification scripts (Python Playwright). Start the app (`npm run dev` or `npm run preview`) then:

    python3 e2e/audit.py     # 6 widths: overflow, 44px targets, broken images, axe (WCAG 2.1 AA)
    python3 e2e/journey.py   # full rule-based journey, desktop. Add `m` for the 390px mobile tab layout
    python3 e2e/ai_mode.py   # AI-connected UI with a MOCKED /api/styling (guardrails, fallbacks, labelling)

Screenshots go to /tmp/linguistics-e2e. ai_mode.py mocks the model; it proves the app's behaviour, not Claude's output.
