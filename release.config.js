const {readFile, writeFile} = require("node:fs/promises");
const {resolve} = require("node:path");

module.exports = {
  "branches": [
    {name: 'beta', prerelease: true},
    "main"
  ],
  "tagFormat": ["v${version}"],
  "plugins": [
    ["@semantic-release/commit-analyzer", {
      "preset": "angular",
      "parserOpts": {
        "noteKeywords": ["BREAKING CHANGE", "BREAKING CHANGES", "BREAKING"]
      }
    }],
    ["@semantic-release/release-notes-generator", {
      "preset": "angular",
    }],
    ["@semantic-release/changelog", {
      "changelogFile": "CHANGELOG.md"
    }],
    "@semantic-release/github",
    {
      async prepare(_config, {cwd, nextRelease}) {
        const propertiesPath = resolve(cwd, "gradle.properties");
        const properties = await readFile(propertiesPath, "utf8");
        const versionProperty = /^ARTIFACT_VERSION=.*/gm;
        if (properties.match(versionProperty)?.length !== 1) {
          throw new Error("Expected exactly one ARTIFACT_VERSION property in gradle.properties");
        }

        const updated = properties.replace(versionProperty, () => `ARTIFACT_VERSION=${nextRelease.version}`);
        if (updated === properties) {
          throw new Error("Expected ARTIFACT_VERSION to change in gradle.properties");
        }
        await writeFile(propertiesPath, updated);
      },
    },
    ["@semantic-release/git", {
      "assets": ["gradle.properties", "CHANGELOG.md"],
      "message": "chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}"
    }],
    ["@semantic-release/exec", {
      "publishCmd": "./gradlew uploadArchives",
    }],
  ],
}
