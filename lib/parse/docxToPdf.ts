import "server-only";
import { spawn } from "node:child_process";
import { access, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Converts a Word document to PDF so a review can show it as it looks.
 *
 * Order (DOCX_TO_PDF=auto, the default):
 * 1. Microsoft Word, on Windows, driven through PowerShell. Best fidelity; needs Word installed.
 * 2. LibreOffice (soffice), on any OS. Set SOFFICE_PATH if it is not in a standard place.
 * If neither works, the review shows the extracted text instead.
 * DOCX_TO_PDF can also be "word", "libreoffice" or "off".
 */
export type Converted = { pdf: Uint8Array<ArrayBuffer> | null; conversion: "WORD" | "LIBREOFFICE" | "NONE" | "FAILED" };

const TIMEOUT_MS = 90_000;

function run(cmd: string, args: string[], env?: Record<string, string>): Promise<number> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (code: number) => { if (!done) { done = true; clearTimeout(timer); resolve(code); } };
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(cmd, args, { windowsHide: true, stdio: "ignore", env: { ...process.env, ...env } });
    } catch {
      return finish(-1);
    }
    const timer = setTimeout(() => { child.kill(); finish(-2); }, TIMEOUT_MS);
    child.on("error", () => finish(-1));
    child.on("exit", (code) => finish(code ?? -1));
  });
}

async function exists(p: string) {
  try { await access(p); return true; } catch { return false; }
}

// Paths come in through environment variables, so nothing from the upload is ever part of the script text.
const WORD_SCRIPT = `
$ErrorActionPreference = 'Stop'
try { $word = New-Object -ComObject Word.Application } catch { exit 3 }
$code = 0
try {
  $word.Visible = $false
  $word.DisplayAlerts = 0
  $doc = $word.Documents.Open($env:IT_DOCX_IN, $false, $true, $false)
  $doc.ExportAsFixedFormat($env:IT_PDF_OUT, 17)
  $doc.Close(0)
} catch { $code = 4 } finally {
  $word.Quit()
  [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($word)
}
exit $code
`;

async function viaWord(input: string, output: string): Promise<boolean | null> {
  if (process.platform !== "win32") return null;
  const encoded = Buffer.from(WORD_SCRIPT, "utf16le").toString("base64");
  const code = await run("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded], { IT_DOCX_IN: input, IT_PDF_OUT: output });
  if (code === 3 || code === -1) return null; // Word (or PowerShell) not available
  return code === 0 && (await exists(output));
}

async function sofficeCandidates(): Promise<string[]> {
  const list = [process.env.SOFFICE_PATH].filter(Boolean) as string[];
  if (process.platform === "win32") {
    for (const base of [process.env.ProgramFiles, process.env["ProgramFiles(x86)"]]) if (base) list.push(path.join(base, "LibreOffice", "program", "soffice.exe"));
  } else if (process.platform === "darwin") {
    list.push("/Applications/LibreOffice.app/Contents/MacOS/soffice");
  }
  const found: string[] = [];
  for (const p of list) if (await exists(p)) found.push(p);
  found.push(process.platform === "win32" ? "soffice.exe" : "soffice"); // on PATH
  return found;
}

async function viaLibreOffice(dir: string, input: string, output: string): Promise<boolean | null> {
  const profile = pathToFileURL(path.join(dir, "lo-profile")).href;
  for (const bin of await sofficeCandidates()) {
    const code = await run(bin, [`-env:UserInstallation=${profile}`, "--headless", "--norestore", "--convert-to", "pdf", "--outdir", dir, input]);
    if (code === -1) continue; // not found, try the next one
    return code === 0 && (await exists(output));
  }
  return null;
}

export async function docxToPdf(bytes: Uint8Array): Promise<Converted> {
  const mode = (process.env.DOCX_TO_PDF ?? "auto").toLowerCase();
  if (mode === "off") return { pdf: null, conversion: "NONE" };
  const dir = await mkdtemp(path.join(tmpdir(), "itrs-docx-"));
  const input = path.join(dir, "resume.docx");
  const output = path.join(dir, "resume.pdf");
  let failed = false;
  try {
    await writeFile(input, bytes);
    if (mode === "auto" || mode === "word") {
      const ok = await viaWord(input, output);
      if (ok) return { pdf: new Uint8Array(await readFile(output)), conversion: "WORD" };
      if (ok === false) failed = true;
    }
    if (mode === "auto" || mode === "libreoffice") {
      const ok = await viaLibreOffice(dir, input, output);
      if (ok) return { pdf: new Uint8Array(await readFile(output)), conversion: "LIBREOFFICE" };
      if (ok === false) failed = true;
    }
    return { pdf: null, conversion: failed ? "FAILED" : "NONE" };
  } catch {
    return { pdf: null, conversion: "FAILED" };
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
