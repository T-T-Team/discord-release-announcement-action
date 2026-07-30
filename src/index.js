const actions = require('@actions/core');

const REPOSITORY_HOST_MAPPING = [
  { filter: "github.com", name: "GitHub" },
  { filter: "gitlab.com", name: "GitLab" },
  { filter: "bitbucket.org", name: "Bitbucket" },
  { filter: "gitea.io", name: "Gitea" }
];
const DONATION_HOST_MAPPING = [
  { filter: "paypal.me", name: "PayPal" },
  { filter: "patreon.com", name: "Patreon" },
  { filter: "ko-fi.com", name: "Ko-fi" }
];
const inputs = {
  webhookUrl: actions.getInput("webhook-url"),
  username: actions.getInput("username"),
  avatarUrl: actions.getInput("avatar-url"),
  message: actions.getInput("message"),
  title: actions.getInput("title"),
  homepage: actions.getInput("homepage"),
  changelog: actions.getInput("changelog"),
  color: actions.getInput("color"),
  iconUrl: actions.getInput("icon-url"),
  note: actions.getInput("note"),
  curseForgeUrl: actions.getInput("curseforge-url"),
  modrinthUrl: actions.getInput("modrinth-url"),
  sourcesUrl: actions.getInput("sources-url"),
  donationUrl: actions.getInput("donation-url"),
  issueTrackerUrl: actions.getInput("issue-tracker-url"),
  wikiUrl: actions.getInput("wiki-url"),
  debug: actions.getBooleanInput("debug-mode")
};

const fieldSpecifications = [
  { src: inputs.curseForgeUrl, title: "CurseForge", text: "Download", inline: true },
  { src: inputs.modrinthUrl, title: "Modrinth", text: "Download", inline: true },
  { src: inputs.sourcesUrl, title: "Sources", text: "Link", textMapping: REPOSITORY_HOST_MAPPING, inline: true },
  { src: inputs.donationUrl, title: "Support us", text: "Link", textMapping: DONATION_HOST_MAPPING, inline: false },
  { src: inputs.issueTrackerUrl, title: "Report Issue", text: "Issue Tracker", inline: true },
  { src: inputs.wikiUrl, title: "Guides", text: "Link", inline: true },
];

async function main() {
  const payload = buildPayload();
  if (actions.isDebug()) {
    actions.debug("Payload content:");
    actions.debug(JSON.stringify(payload, null, 2));
  }
  actions.info("Sending Discord notification...");
  if (inputs.debug) {
    actions.info(`DEBUG MODE ENABLED - LOGGING PAYLOAD ONLY\n${JSON.stringify(payload, null, 2)}`);
  } else {
    const response = await fetch(inputs.webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const body = await response.text();
      if (actions.isDebug()) {
        actions.debug("Response content:");
        actions.debug(body);
      }
      throw new Error(`Failed to trigger webhook: ${response.status} ${response.statusText}: ${body}`);
    }
    actions.info("Webhook triggered successfully");
  }
}

function buildPayload() {
  return {
    username: inputs.username,
    avatar_url: inputs.avatarUrl,
    content: inputs.message,
    embeds: [
      buildEmbed()
    ]
  }
}

function buildEmbed() {
  const fields = buildFields();
  const footerNote = buildFooter();
  return {
    title: inputs.title,
    url: inputs.homepage,
    description: inputs.changelog,
    color: Number.parseInt(inputs.color, 10),
    thumbnail: {
      url: inputs.iconUrl
    },
    footer: footerNote,
    fields
  }
}

function buildFields() {
  const fields = [];
  for (const fieldSpec of fieldSpecifications) {
    if (!fieldSpec.src) {
      continue;
    }
    const linkTitle = fieldSpec.textMapping
      ? getMappedDisplayName(fieldSpec.src, fieldSpec.textMapping, fieldSpec.text)
      : fieldSpec.text;

    fields.push(createField(
      fieldSpec.src,
      fieldSpec.title,
      linkTitle,
      fieldSpec.inline
    ));
  }
  return fields;
}

function getMappedDisplayName(url, mappings, defaultText = "Link") {
  const hostSpec = mappings.find(mapping => url.includes(mapping.filter));
  return hostSpec ? hostSpec.name : defaultText;
}

function createField(url, title, linkTitle, inline = false) {
  return {
    name: title,
    value: `[${linkTitle}](<${url}>)`,
    inline
  }
}

function buildFooter() {
  if (inputs.note) {
    return {
      text: inputs.note
    }
  }
}

main()
  .catch(e => actions.setFailed(e.message));