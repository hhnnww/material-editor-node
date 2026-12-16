import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const APP_ROOT = path.resolve(import.meta.dirname, "..");

const TARGETS = [
	{
		key: "ps",
		htmlFile: "ps.html",
		bundleId: "com.material-editor.cep.ps",
		extensionId: "com.material-editor.cep.ps.panel",
		bundleName: "小夕素材助手 (PS)",
		menuName: "小夕素材助手 (PS)",
		debugPort: 8088,
		hosts: [
			{ name: "PHXS", version: "[20.0,99.9]" },
			{ name: "PHSP", version: "[20.0,99.9]" },
		],
	},
	{
		key: "ai",
		htmlFile: "ai.html",
		bundleId: "com.material-editor.cep.ai",
		extensionId: "com.material-editor.cep.ai.panel",
		bundleName: "小夕素材助手 (AI)",
		menuName: "小夕素材助手 (AI)",
		debugPort: 8089,
		hosts: [{ name: "ILST", version: "[24.0,99.9]" }],
	},
];

function createManifestXml(cfg) {
	const hostLines = cfg.hosts.map((h) => `\t\t\t<Host Name="${h.name}" Version="${h.version}" />`).join("\n");
	return `<?xml version="1.0" encoding="UTF-8"?>
<ExtensionManifest Version="7.0" ExtensionBundleId="${cfg.bundleId}" ExtensionBundleVersion="1.0.0" ExtensionBundleName="${cfg.bundleName}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
	<ExtensionList>
		<Extension Id="${cfg.extensionId}" Version="1.0.0" />
	</ExtensionList>
	<ExecutionEnvironment>
		<HostList>
${hostLines}
		</HostList>
		<LocaleList>
			<Locale Code="All" />
		</LocaleList>
		<RequiredRuntimeList>
			<RequiredRuntime Name="CSXS" Version="11.0" />
		</RequiredRuntimeList>
	</ExecutionEnvironment>
	<DispatchInfoList>
		<Extension Id="${cfg.extensionId}">
			<DispatchInfo>
				<Resources>
					<MainPath>./index.html</MainPath>
					<ScriptPath>./jsx/host.jsx</ScriptPath>
					<CEFCommandLine>
						<Parameter>--enable-nodejs</Parameter>
						<Parameter>--mixed-context</Parameter>
					</CEFCommandLine>
				</Resources>
				<Lifecycle>
					<AutoVisible>true</AutoVisible>
				</Lifecycle>
				<UI>
					<Type>Panel</Type>
					<Menu>${cfg.menuName}</Menu>
					<Geometry>
						<Size>
							<Height>440</Height>
							<Width>300</Width>
						</Size>
						<MinSize>
							<Height>320</Height>
							<Width>240</Width>
						</MinSize>
					</Geometry>
				</UI>
			</DispatchInfo>
		</Extension>
	</DispatchInfoList>
</ExtensionManifest>
`;
}

function createDebugXml(cfg) {
	const hostLines = cfg.hosts.map((h) => `\t\t\t<Host Name="${h.name}" Port="${cfg.debugPort}" />`).join("\n");
	return `<?xml version="1.0" encoding="UTF-8"?>
<ExtensionList>
	<Extension Id="${cfg.extensionId}">
		<HostList>
${hostLines}
		</HostList>
	</Extension>
</ExtensionList>
`;
}

const viteBin = path.resolve(APP_ROOT, "node_modules", ".bin", process.platform === "win32" ? "vite.cmd" : "vite");
const sharedJsx = fs.readFileSync(path.resolve(APP_ROOT, "src/jsx/shared/json-result.jsx"), "utf8");

for (const cfg of TARGETS) {
	console.log(`\n[CEP Build] Building ${cfg.key.toUpperCase()} extension (${cfg.bundleId})...`);
	execFileSync(viteBin, ["build"], {
		cwd: APP_ROOT,
		stdio: "inherit",
		shell: process.platform === "win32",
		env: { ...process.env, CEP_TARGET: cfg.key },
	});

	const outDir = path.resolve(APP_ROOT, "dist", cfg.key);
	const builtHtml = path.resolve(outDir, cfg.htmlFile);
	const indexHtml = path.resolve(outDir, "index.html");
	if (fs.existsSync(builtHtml)) {
		fs.renameSync(builtHtml, indexHtml);
	}

	// Write bundled ExtendScript host
	const hostJsx = fs.readFileSync(path.resolve(APP_ROOT, `src/jsx/${cfg.key}/host.jsx`), "utf8");
	const jsxDir = path.resolve(outDir, "jsx");
	fs.mkdirSync(jsxDir, { recursive: true });
	fs.writeFileSync(path.resolve(jsxDir, "host.jsx"), `${sharedJsx}\n${hostJsx}`, "utf8");

	// Write CSXS/manifest.xml
	const csxsDir = path.resolve(outDir, "CSXS");
	fs.mkdirSync(csxsDir, { recursive: true });
	fs.writeFileSync(path.resolve(csxsDir, "manifest.xml"), createManifestXml(cfg), "utf8");

	// Write .debug
	fs.writeFileSync(path.resolve(outDir, ".debug"), createDebugXml(cfg), "utf8");

	console.log(`[CEP Build] Ready: ${outDir}`);
}
