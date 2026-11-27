# Agent Video Starter

Make a video with an AI agent through six reviewable stages. Your agent creates the brief, storyboard, animatic, style frames, and production files as the project progresses. Each video keeps enough context in its own folder for a fresh session to pick up the work.

```sh
git clone https://github.com/robertpitt/agent-video-starter.git
cd agent-video-starter
```

Open the clone in an agent that can read and write local files. Start with this prompt:

> Read the root AGENTS.md. Start a video called First Light for first-time gardeners. Help me find a concept for a 15-second vertical video and give me two creative directions to review.

To resume in another session:

> Read the root AGENTS.md and resume First Light from its session and review notes. Show me the next revision of the active stage.

The root [AGENTS.md](../AGENTS.md) is the shared entry point. It links directly to the guides and skills, so an agent can read them without a skill installer. For an agent that uses a different instruction filename, the same explicit prompt works whenever the agent can read local files. Agent-specific configuration is covered by the [AGENTS.md standard](https://agents.md/#faq).

## Guides

- [Workflow and session handoff](workflow.md)
- [Beat sheet and timeline](timeline.md)
- [Drawing wireframes and making a review contact sheet](skills/wireframe-storyboard/SKILL.md)
- [Building and reviewing an animatic](skills/animatic/SKILL.md)
- [Rendering and production QA](production.md)

The starter is available under the [MIT license](LICENSE).
