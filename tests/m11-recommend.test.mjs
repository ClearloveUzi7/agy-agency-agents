import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { listExperts } from "../lib/catalog.mjs";
import { INTENTS, recommendExperts } from "../lib/recommend.mjs";
import { handleJsonRpcMessage } from "../mcp-server.mjs";

describe("M11 expert recommender", () => {
  it("routes the three canonical beginner questions", () => {
    const audit = recommendExperts(
      "我这个项目，完全是ai生成的代码，我想对这个项目进行全量审计，我不知道找哪一个专家"
    );
    assert.ok(audit.intents.some((i) => i.id === "code-audit"));
    assert.equal(audit.experts[0].slug, "security-ai-generated-code-auditor");
    assert.ok(audit.teams.some((t) => t.id === "security-audit"));
    assert.equal(audit.fallback, false);

    const translate = recommendExperts(
      "我写了一篇中文论文，我想翻译成英文，需要标准化的翻译和格式，我应该找哪个专家"
    );
    const slugs = translate.experts.map((e) => e.slug);
    assert.ok(slugs.includes("language-translator"));
    assert.ok(slugs.includes("research-academic-writing-coach"));
    assert.equal(translate.fallback, false);

    const travel = recommendExperts(
      "我想出一份7天6夜的柬埔寨旅游计划，有专家为我规划详细的路线嘛"
    );
    assert.equal(travel.experts[0].slug, "travel-planner");
    assert.ok(travel.experts.every((e) => e.score >= 15));
    assert.equal(travel.fallback, false);
  });

  it("returns an honest fallback for unrelated questions", () => {
    const result = recommendExperts("今天天气怎么样");
    assert.equal(result.fallback, true);
    assert.ok(result.guidance.includes("产出物"));
  });

  it("routes the three restored team shapes", () => {
    const content = recommendExperts("想给公众号做三个选题，顺便定一下标题和大纲");
    const contentTeam = content.teams.find((t) => t.id === "content-planning");
    assert.ok(contentTeam, "content-planning team must be recommended");
    assert.equal(contentTeam.mode, "parallel");
    assert.deepEqual(
      contentTeam.members.map((m) => m.slug),
      ["marketing-content-creator", "product-trend-researcher", "marketing-editorial-quality-editor"]
    );

    const data = recommendExperts("上个月 DAU 掉了 12%，帮我复盘并排查异常");
    const dataTeam = data.teams.find((t) => t.id === "data-diagnostics");
    assert.ok(dataTeam, "data-diagnostics team must be recommended");
    assert.equal(dataTeam.mode, "relay");
    assert.equal(dataTeam.members[0].slug, "engineering-data-engineer");

    const research = recommendExperts("帮我调研一下 AI 编程工具这个赛道的行业格局和方案利弊");
    const researchTeam = research.teams.find((t) => t.id === "topic-research");
    assert.ok(researchTeam, "topic-research team must be recommended");
    assert.equal(researchTeam.mode, "review");

    const researchReport = recommendExperts("我想系统研究一下 AI 编程工具的监管走向，出一份专题报告");
    assert.ok(
      researchReport.teams.some((t) => t.id === "topic-research"),
      "专题 / 研究报告 phrasing must still route to topic-research"
    );
  });

  it("routes the three examples printed in the README", () => {
    // Both READMEs use these three sentences to show what the recommender does.
    // They are pinned here so the documentation cannot drift away from the router.
    const a11y = recommendExperts("审一下这个界面的无障碍");
    assert.equal(a11y.experts[0].slug, "design-wcag-accessibility-auditor");

    const review = recommendExperts("上线前会审当前的数据库表与服务边界");
    assert.ok(
      review.teams.some((t) => t.id === "tech-review"),
      "tech-review must be recommended for a go-live review question"
    );

    const copyright = recommendExperts("按工作区里的源码整理我的中国软著申请材料");
    assert.equal(copyright.experts[0].slug, "legal-software-copyright-specialist");
    assert.ok(copyright.intents.some((i) => i.id === "ip-registration"));
  });

  it("rejects an empty query", () => {
    assert.throws(() => recommendExperts("   "), /non-empty task description/);
  });

  it("keeps every curated slug and team id real", () => {
    const slugs = new Set(listExperts().map((e) => e.slug));
    for (const intent of INTENTS) {
      for (const slug of intent.experts) {
        assert.ok(slugs.has(slug), `unknown expert slug in intent ${intent.id}: ${slug}`);
      }
    }
    const result = recommendExperts("全量代码审计");
    for (const team of result.teams) {
      assert.ok(team.members.length > 0);
      for (const member of team.members) {
        assert.ok(slugs.has(member.slug), `unknown team member ${member.slug}`);
      }
    }
  });

  it("exposes agency_recommend_experts over JSON-RPC", async () => {
    const res = await handleJsonRpcMessage({
      jsonrpc: "2.0",
      id: 91,
      method: "tools/call",
      params: {
        name: "agency_recommend_experts",
        arguments: { task: "中文论文翻译成英文，要标准格式", limit: 2 }
      }
    });
    assert.ok(res.result, res.error?.message);
    assert.equal(res.result.isError, false);
    const payload = JSON.parse(res.result.content[0].text);
    assert.equal(payload.query, "中文论文翻译成英文，要标准格式");
    assert.ok(payload.experts.length >= 1 && payload.experts.length <= 2);
    assert.match(payload.experts[0].summon, /^agency_summon_expert\(/);
  });
});
