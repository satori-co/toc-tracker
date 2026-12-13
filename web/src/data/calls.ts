// Funder calls: projects a funder has said it wants someone to build.
// Source: Coefficient Giving, Project Tailwind initiatives page (text as archived December 5, 2026).
// The tagline and "wants" lines are the funder's own words. Shipped as static data so the list
// deploys with the front end; a person's hand-raise is stored on their page as a group tag.

export interface FunderCall {
  slug: string;
  name: string;
  /** Shorter name used in the hand-raise tag when the full name is too long for a tag. */
  tagName?: string;
  group: string;
  featured: boolean;
  tagline: string;
  wants: string;
}

export const CALLS_FUNDER = 'Coefficient Giving';
export const CALLS_PROGRAM = 'Project Tailwind';
export const CALLS_SOURCE_URL = 'https://coefficientgiving.org/tailwind/initiatives/';

export const FUNDER_CALLS: FunderCall[] = [
  {
    "slug": "frontier-lab-accountability",
    "name": "Frontier lab accountability",
    "group": "Independent assessment",
    "featured": true,
    "tagline": "Independent tracking, comparison, and review of frontier labs' safety-relevant practices.",
    "wants": "We think there's space for multiple organizations focused on producing clear, regularly updated analysis of frontier lab safety practices and claims."
  },
  {
    "slug": "misalignment-red-team",
    "name": "Misalignment red team",
    "group": "Independent assessment",
    "featured": true,
    "tagline": "Discover misalignment properties in frontier models before the world finds out the hard way.",
    "wants": "We'd like to see a new organization develop a more thorough and reliable toolkit for identifying and assessing dangerous propensities in frontier models."
  },
  {
    "slug": "control-red-team",
    "name": "Control red team",
    "group": "Independent assessment",
    "featured": false,
    "tagline": "Stress-test AI companies' security and control protocols before a misaligned AI does.",
    "wants": "We urgently need to seed new efforts to stress-test the security measures and control protocols put in place by frontier AI companies. A new organization in this space should focus on expanding penetration testing – and we'd be especially excited about teams with pen testing expertise – and other stress-testing techniques."
  },
  {
    "slug": "bio-safeguards-red-team",
    "name": "Bio safeguards red team",
    "group": "Independent assessment",
    "featured": false,
    "tagline": "Systematic red teaming of gene synthesis and AIxBio safeguards.",
    "wants": "We'd like to see a standing, well-resourced red team unit running regular \"in-situ\" adversarial testing of gene synthesis providers, frontier AI labs, and other important biotech chokepoints (e.g., pathogen repositories, contract research organizations) across multiple jurisdictions."
  },
  {
    "slug": "independent-ai-auditors",
    "name": "Independent AI auditors",
    "group": "Independent assessment",
    "featured": false,
    "tagline": "Build the independent audit capacity necessary for AI regulation to succeed.",
    "wants": "We want someone to build and provide a professional, consistent service offering, with assessors who are technically informed."
  },
  {
    "slug": "investigations-for-secret-loyalties",
    "name": "Investigations for secret loyalties",
    "group": "Independent assessment",
    "featured": false,
    "tagline": "Determine whether companies can prevent a small group of people from bending AI to their own interests.",
    "wants": "We'd like to support a new organization specializing in auditing AI companies' ability to prevent secret loyalty insertion.",
    "tagName": "Secret loyalties investigations"
  },
  {
    "slug": "misleadingness-evaluations",
    "name": "Misleadingness evaluations",
    "group": "Independent assessment",
    "featured": false,
    "tagline": "Build evaluations that incentivize labs to make models less misleading on fuzzy tasks.",
    "wants": "We'd like to have evaluations that measure how misleading a model is on conceptually complicated tasks, especially AI safety-related tasks."
  },
  {
    "slug": "oversight-of-cot-monitorability",
    "name": "Oversight of CoT monitorability",
    "group": "Research institutions",
    "featured": true,
    "tagline": "Measure how monitorable frontier model chains of thought are, track if that property degrades, and identify ways to preserve it.",
    "wants": "We need an independent third party that measures monitorability and stress-tests the claims that labs make about it."
  },
  {
    "slug": "ai-character-evaluator",
    "name": "AI character evaluator",
    "group": "Research institutions",
    "featured": true,
    "tagline": "Improve our understanding of AIs' behavioral tendencies and overall values.",
    "wants": "We'd like to see a research effort that develops a rigorous methodology for evaluating models' character."
  },
  {
    "slug": "unclaimed-research-labs",
    "name": "Unclaimed research labs",
    "group": "Research institutions",
    "featured": true,
    "tagline": "Build a research lab around one of the many promising safety agendas still waiting for a team.",
    "wants": "We've highlighted a few especially promising research agendas above, but we'd love to support an even broader range of new focused research organizations focused on topics such as:"
  },
  {
    "slug": "training-run-fault-injections",
    "name": "Training run fault injections",
    "group": "Research institutions",
    "featured": false,
    "tagline": "Construct misaligned models in vitro to map which training procedures contribute to misalignment.",
    "wants": "We need an organization to set up large-scale, realistic training pipelines that can be repeatedly perturbed and re-run to assess what makes misalignment more or less likely."
  },
  {
    "slug": "threat-modeling-institute",
    "name": "Threat modeling institute",
    "group": "Research institutions",
    "featured": false,
    "tagline": "Develop and curate the best models of how catastrophic risks from AI could occur.",
    "wants": "We'd like to see an organization that does two things. First, it would conduct in-house research to improve new or underdeveloped threat models, including: long-horizon agentic operation, recursive self-improvement, collusion with other AI agents, manipulation, secret loyalties, various paths toward power concentration, and gradual disempowerment."
  },
  {
    "slug": "alignment-moonshots",
    "name": "Alignment moonshots",
    "group": "Research institutions",
    "featured": false,
    "tagline": "Pioneer alignment techniques robust enough to trust with superintelligent AI.",
    "wants": "Each of these research agendas has serious obstacles; we think of each as a high-value but low-probability shot on goal. We would need several more promising bets, at least, in order to have a high chance of developing high-assurance alignment solutions."
  },
  {
    "slug": "rogue-incident-detection",
    "name": "Rogue incident detection",
    "group": "Evidence generation",
    "featured": true,
    "tagline": "Independent detection of real-world AI-driven attacks.",
    "wants": "We want an independent organization that collects evidence of in-the-wild AI attacks."
  },
  {
    "slug": "ai-incident-investigations",
    "name": "AI incident investigations",
    "group": "Evidence generation",
    "featured": true,
    "tagline": "Investigate reports of misalignment or misuse and determine their implications.",
    "wants": "We'd like a small team to investigate these incidents as they happen and publish their judgments: What happened and why? How should this affect our understanding of AI capabilities and risks?"
  },
  {
    "slug": "frontier-capabilities-observatory",
    "name": "Frontier capabilities observatory",
    "group": "Evidence generation",
    "featured": true,
    "tagline": "Provide decision-makers with clear demonstrations of what frontier AI models can do.",
    "wants": "We're interested in organizations that can identify and explain the capabilities and risks key decision-makers need to understand about new frontier models. The org could also have the capacity to produce briefings and memos tailored to different audiences on short turnarounds."
  },
  {
    "slug": "state-of-ai-risk",
    "name": "State of AI risk",
    "group": "Evidence generation",
    "featured": false,
    "tagline": "Publish canonical living literature reviews on what we know about different risks from advanced AI.",
    "wants": "We'd like to see an organization that can synthesize existing evidence into clear, even-handed, public-facing materials, possibly as a living literature review."
  },
  {
    "slug": "biological-uplift-demos",
    "name": "Biological uplift demos",
    "group": "Evidence generation",
    "featured": false,
    "tagline": "Create and use demos to communicate frontier AI-bio uplift to policymakers.",
    "wants": "We would like to see a standing \"AI-bio demo team\" – with credible biology expertise, well-honed materials, and calibrated practices around information hazards – which can deliver briefings to senior staff in relevant Congressional offices and executive-branch agencies."
  },
  {
    "slug": "agreement-verification-technology",
    "name": "Agreement verification technology",
    "group": "AI security & verification",
    "featured": true,
    "tagline": "Build the technology and protocols to enable and verify agreements on safe AI development.",
    "wants": "We'd like to see an ambitious R&D project that builds secure and deployable hardware and develops end-to-end verification protocols."
  },
  {
    "slug": "security-capacity-buildout",
    "name": "Security capacity buildout",
    "group": "AI security & verification",
    "featured": true,
    "tagline": "Build the talent pipelines and infrastructure to bring AI projects in the U.S. to SL4 and SL5.",
    "wants": "We'd like an org that helps AI companies find the necessary talent to reach security levels 4 and 5, and that supports the U.S. government in building the cyber capacity needed to respond to future AI threat models."
  },
  {
    "slug": "ai-integrity-standards",
    "name": "AI integrity standards",
    "group": "AI security & verification",
    "featured": false,
    "tagline": "Build security protocols that provide assurance an AI's integrity has not been compromised.",
    "wants": "We'd like to see research that identifies and prioritizes attack surfaces, empirical studies of mitigations, and synthesis of this work into a practical standard that maps security protocols to assurance levels."
  },
  {
    "slug": "think-tank-for-ai-labs",
    "name": "Think tank for AI labs",
    "group": "Public goods",
    "featured": true,
    "tagline": "On-demand independent expertise for frontier AI safety and governance teams.",
    "wants": "We imagine a San Francisco-based think tank that can continuously synthesize and codify excellent safety practices, then deliver them through two channels:"
  },
  {
    "slug": "ai-for-decision-makers",
    "name": "AI for decision-makers",
    "group": "Public goods",
    "featured": true,
    "tagline": "Build AI tools that improve the quality of what could be the world's most important decisions.",
    "wants": "We'd like to see more work on improving AI tools for societal decision-making – tools that make key decision-makers better informed, better calibrated, and harder to fool."
  },
  {
    "slug": "ai-uplift-for-ai-safety",
    "name": "AI uplift for AI safety",
    "group": "Public goods",
    "featured": false,
    "tagline": "Help the independent ecosystem make good use of frontier capabilities.",
    "wants": "We want to fund AI uplift consultancies staffed by \"AI power users\" who experiment with tools and workflows and track what is working at the frontier, and push that knowledge out to those working on AI safety."
  },
  {
    "slug": "compute-cluster-for-ai-safety",
    "name": "Compute cluster for AI safety",
    "group": "Public goods",
    "featured": false,
    "tagline": "Build and run a GPU cluster that serves the AI safety nonprofit ecosystem.",
    "wants": "We think there should be a dedicated organization focused on helping AI safety research groups meet their compute needs."
  },
  {
    "slug": "datasets-for-ai-safety",
    "name": "Datasets for AI safety",
    "group": "Public goods",
    "featured": false,
    "tagline": "Build datasets and environments that differentially improve AI safety capabilities.",
    "wants": "We'd be excited to see organizations that can provide datasets and RL environments to frontier AI companies in order to help make models differentially better at domains like AI alignment, AI control, cyberdefense, biosecurity, and more."
  },
  {
    "slug": "grand-awards-for-ai-safety",
    "name": "Grand awards for AI safety",
    "group": "Public goods",
    "featured": false,
    "tagline": "Run competitions for important work in AI safety.",
    "wants": "Build a new organization that develops expertise at running, advertising, and coordinating the judging for prizes and competitions."
  },
  {
    "slug": "senior-talent-headhunting",
    "name": "Senior talent headhunting",
    "group": "Talent acceleration",
    "featured": true,
    "tagline": "Recruit senior or specialized talent to work on important areas in AI safety.",
    "wants": "We'd like an impact-motivated headhunting firm dedicated to engaging and recruiting senior or specialized talent."
  },
  {
    "slug": "talent-matchmaking",
    "name": "Talent matchmaking",
    "group": "Talent acceleration",
    "featured": false,
    "tagline": "Build infrastructure to fill important roles in the AI safety ecosystem.",
    "wants": "An ambitious version of this project would aim to provide scalable support to organizations and grantmakers looking to fill important roles, including founder roles."
  },
  {
    "slug": "mid-career-entry-points",
    "name": "Mid-career entry points",
    "group": "Talent acceleration",
    "featured": false,
    "tagline": "Expand opportunities for experienced professionals to join AI safety orgs.",
    "wants": "Someone looking to own this problem should start with building a deep understanding of the frictions and barriers preventing successful mid-career people from moving into the space."
  },
  {
    "slug": "ai-context-accelerator",
    "name": "AI context accelerator",
    "group": "Talent acceleration",
    "featured": false,
    "tagline": "Help experienced professionals build the context and networks for AI safety leadership roles.",
    "wants": "We'd like this organization to provide bespoke and high-touch context-building programs for impressive and experienced people looking to transition into AI safety – think intensive, paid, executive-education-style programs for professionals with 15+ years of relevant experience."
  },
  {
    "slug": "philanthropic-startup-incubator",
    "name": "Philanthropic startup incubator",
    "group": "Talent acceleration",
    "featured": false,
    "tagline": "Build the infrastructure to launch and scale cohorts of new AI safety projects.",
    "wants": "We'd like to see more organizations try to run the Charity Entrepreneurship playbook for AI safety and global catastrophic risk: shortlist high-priority projects through research or partnerships with CG or other organizations with great project ideas, recruit and select exceptional would-be founders, run an intensive cohort to match co-founders and org ideas, and launch each team with seed funding, networks, and advisors."
  },
  {
    "slug": "fiscal-sponsors",
    "name": "Fiscal sponsors",
    "group": "Talent acceleration",
    "featured": false,
    "tagline": "Build fiscal sponsorship capacity to absorb new organizations over the next 1-2 years.",
    "wants": "We want the best fiscal sponsors to grow to take on more projects, and we want more fiscal sponsors so the ecosystem doesn't rest on a few points of failure."
  },
  {
    "slug": "cross-sector-convenings",
    "name": "Cross-sector convenings",
    "group": "Convenings",
    "featured": false,
    "tagline": "Facilitate engagement among key groups working on frontier AI.",
    "wants": "The primary goal is to create good environments for in-person engagement between people thinking seriously about frontier AI systems."
  },
  {
    "slug": "subfield-forums",
    "name": "Subfield forums",
    "group": "Convenings",
    "featured": false,
    "tagline": "Run events aimed at focusing attention on specific areas within AI safety.",
    "wants": "We'd like to see more conferences or workshops in neglected AI safety subfields, including (not a complete list):"
  },
  {
    "slug": "events-as-a-service",
    "name": "Events as a service",
    "group": "Convenings",
    "featured": false,
    "tagline": "Make sure every organization that wants to run an event can do so easily.",
    "wants": "We'd like there to be one or more teams that partner with other organizations in the space, taking on the logistics to enable more high-value events."
  }
];
