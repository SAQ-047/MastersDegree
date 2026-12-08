#!/usr/bin/env python3
"""Build the CEUR manuscript from the supplied template and verified results.

Document preparation only: python-docx and matplotlib are required. The
classification experiment in reproducibility/ uses the standard library.
"""
from __future__ import annotations

import csv
import json
import math
from copy import deepcopy
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZipFile

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from lxml import etree

ROOT = Path(__file__).resolve().parent
TEMPLATE = ROOT.parent / "CEUR-Template-1col.docx"
RESULTS = ROOT / "reproducibility/results"
OUTPUT = ROOT / "2026-Bari-IHCAIS-CEUR.docx"
FIGURES = ROOT / "figures"
FIGURES.mkdir(exist_ok=True)
CONTENT = json.loads((ROOT / "manuscript.json").read_text())


def read_csv(name):
    with (RESULTS / name).open(newline="", encoding="utf-8") as stream:
        return list(csv.DictReader(stream))


metrics = read_csv("final_metrics.csv")
boot = read_csv("bootstrap_differences.csv")
descriptive = read_csv("descriptive_stats.csv")
metric_by_name = {row["model"]: row for row in metrics}
base = metric_by_name["weighted_logistic"]
candidate = metric_by_name["cost_sensitive_stump_boosting"]
labels = ["Majority", "Wear/torque rule", "Weighted LR", "Stump ensemble"]


def plots():
    for directory in [Path.home() / "Library/Fonts", Path("/Library/Fonts")]:
        if directory.exists():
            for font in directory.glob("Libertinus*.otf"):
                font_manager.fontManager.addfont(str(font))
    plt.rcParams.update({
        "font.family": "serif", "font.serif": ["Libertinus Serif", "DejaVu Serif"],
        "font.size": 10, "axes.spines.top": False, "axes.spines.right": False,
        "axes.titleweight": "bold", "savefig.facecolor": "white",
    })
    selected = metrics[1:]
    fig, axes = plt.subplots(2, 2, figsize=(5.9, 4.0), layout="constrained")
    for ax, (key, title) in zip(axes.flat, [
        ("precision", "Precision"), ("recall", "Recall"),
        ("f1", "F1"), ("pr_auc", "Average precision"),
    ]):
        values = [float(row[key]) for row in selected]
        ax.barh([2, 1, 0], values, color=["#a0a0a0", "#204a70", "#879eb1"], height=0.55)
        ax.set_yticks([2, 1, 0], ["Rule", "Weighted LR", "Stumps"])
        ax.set_xlim(0, 0.85)
        ax.set_xticks([0, 0.25, 0.50, 0.75])
        ax.set_title(title, fontsize=11)
        ax.grid(axis="x", alpha=0.15)
        ax.set_axisbelow(True)
        for y, value in zip([2, 1, 0], values):
            ax.text(value + 0.02, y, f"{value:.3f}", va="center", fontsize=9)
    fig.savefig(FIGURES / "test_metrics.png", dpi=300)
    fig.savefig(FIGURES / "test_metrics.pdf")
    plt.close(fig)

    names = {"f1": "F1", "pr_auc": "Average precision",
             "recall_at_precision_0_50": "Recall at precision >= 0.50",
             "expected_cost": "Normalized error cost"}
    fig, axes = plt.subplots(2, 2, figsize=(5.9, 3.8), layout="constrained")
    for ax, row in zip(axes.flat, boot):
        mean, low, high = [float(row[key]) for key in ["mean_diff", "ci_low", "ci_high"]]
        ax.axvline(0, color="black", linewidth=0.8, linestyle="--")
        ax.hlines(0, low, high, color="#204a70", linewidth=2.8)
        ax.plot(mean, 0, "o", color="#204a70", markersize=5)
        ax.set_xlim(-0.32, 0.23)
        ax.set_ylim(-1.2, 1.2)
        ax.set_yticks([])
        ax.set_xticks([-0.3, -0.15, 0, 0.15])
        ax.set_title(names[row["metric"]], fontsize=10)
        ax.text(0.5, 0.14, f"{mean:+.3f} [{low:+.3f}, {high:+.3f}]",
                transform=ax.transAxes, ha="center", fontsize=9)
        ax.spines["left"].set_visible(False)
        ax.set_xlabel("Ensemble minus logistic", fontsize=9)
    fig.savefig(FIGURES / "paired_bootstrap.png", dpi=300)
    fig.savefig(FIGURES / "paired_bootstrap.pdf")
    plt.close(fig)


def no_numbering(paragraph):
    props = paragraph._p.get_or_add_pPr()
    num = OxmlElement("w:numPr")
    numid = OxmlElement("w:numId")
    numid.set(qn("w:val"), "0")
    num.append(numid)
    props.append(num)


def footnote_ref(paragraph, note_id, mark=None):
    run = paragraph.add_run()
    node = OxmlElement("w:footnoteReference")
    node.set(qn("w:id"), str(note_id))
    if mark:
        node.set(qn("w:customMarkFollows"), "1")
        run.font.superscript = True
    else:
        run.font.color.rgb = RGBColor(255, 255, 255)
    run._r.append(node)
    if mark:
        run.add_text(mark)


def add_table(document, number, caption, headers, rows, widths):
    p = document.add_paragraph(f"Table {number}", style="Table number")
    p.paragraph_format.keep_with_next = True
    p = document.add_paragraph(caption, style="Table caption")
    p.paragraph_format.keep_with_next = True
    table = document.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    for col, width in zip(table.columns, widths):
        col.width = Inches(width)
    for idx, text in enumerate(headers):
        table.rows[0].cells[idx].text = text
    repeat = OxmlElement("w:tblHeader")
    table.rows[0]._tr.get_or_add_trPr().append(repeat)
    for values in rows:
        for cell, text in zip(table.add_row().cells, values):
            cell.text = str(text)
    borders = OxmlElement("w:tblBorders")
    for edge in ["top", "bottom", "insideH"]:
        border = OxmlElement(f"w:{edge}")
        border.set(qn("w:val"), "single")
        border.set(qn("w:sz"), "4")
        border.set(qn("w:color"), "BBBBBB")
        borders.append(border)
    table._tbl.tblPr.append(borders)
    for row_idx, row in enumerate(table.rows):
        row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        for col_idx, cell in enumerate(row.cells):
            cell.width = Inches(widths[col_idx])
            for para in cell.paragraphs:
                para.style = document.styles["Normal"]
                para.paragraph_format.first_line_indent = Inches(0)
                para.paragraph_format.space_before = Pt(2)
                para.paragraph_format.space_after = Pt(2)
                para.alignment = WD_ALIGN_PARAGRAPH.LEFT
                for run in para.runs:
                    run.bold = row_idx == 0
    return table


def table_spec(key):
    if key == "dataset":
        return ("Data and input representation; counts are measured from the local CSV.",
                ["Item", "Specification"], [
                    ["Records and labels", "10,000 records; 339 failures (3.39%)"],
                    ["Train / test", "6,999 / 3,001 records; 237 / 102 failures"],
                    ["Numeric inputs", "Air and process temperature; rotational speed; torque; tool wear"],
                    ["Product type", "Three one-hot indicators: H, L, M"],
                    ["Excluded identifiers", "UDI; Product ID"],
                    ["Excluded label columns", "TWF; HDF; PWF; OSF; RNF"],
                ], [1.65, 4.25])
    if key == "settings":
        return ("Learning and operating-point settings fixed in the supplied implementation.",
                ["Component", "Setting"], [
                    ["Split", "Stratified 70/30 within class; seed 42"],
                    ["Positive / negative weight", "6,762/237 (about 28.53) / 1"],
                    ["Logistic regression", "1,400 epochs; learning rate 0.08; L2 = 0.001"],
                    ["Stump ensemble", "55 stumps; learning rate 0.32; up to 12 split candidates per input"],
                    ["Threshold selection", "Grid 0.01–0.99; maximize training F1; break ties by 10:1 cost"],
                    ["Selected thresholds", "Weighted LR: 0.88; ensemble: 0.75"],
                    ["Bootstrap", "400 paired test-row resamples; seed 2026; no refitting"],
                ], [1.65, 4.25])
    if key == "metrics":
        rows = [[label] + [f"{float(row[k]):.3f}" for k in [
            "precision", "recall", "f1", "pr_auc", "recall_at_precision_0_50", "expected_cost"
        ]] for label, row in zip(labels, metrics)]
        return ("Test metrics. P: precision; R: recall; AP: average precision; R50: maximum test recall at precision >= 0.50; C: normalized 10:1 error cost. R50 is exploratory.",
                ["Model", "P", "R", "F1", "AP", "R50", "C"], rows,
                [1.55, 0.725, 0.725, 0.725, 0.725, 0.725, 0.725])
    if key == "confusion":
        rows = [[label] + [row[k] for k in ["tp", "fp", "tn", "fn"]] +
                [str(int(row["tp"]) + int(row["fp"]))] for label, row in zip(labels, metrics)]
        return ("Test confusion counts and total alerts at the selected operating points.",
                ["Model", "TP", "FP", "TN", "FN", "Alerts"], rows,
                [1.65, 0.85, 0.85, 0.85, 0.85, 0.85])
    if key == "bootstrap":
        names = {"f1": "F1", "pr_auc": "AP", "recall_at_precision_0_50": "Recall at P >= .50", "expected_cost": "Cost"}
        rows = [[names[row["metric"]],
                 f"{float(candidate[row['metric']]) - float(base[row['metric']]):+.5f}",
                 f"{float(row['mean_diff']):+.5f}",
                 f"{float(row['ci_low']):+.5f}",
                 f"{float(row['ci_high']):+.5f}"] for row in boot]
        return ("Ensemble-minus-logistic differences. Observed: original-test difference; mean: bootstrap mean; lower/upper: paired percentile interval limits.",
                ["Metric", "Observed", "Mean", "Lower", "Upper"], rows,
                [1.65, 1.0625, 1.0625, 1.0625, 1.0625])
    if key == "descriptive":
        names = ["Air temp. [K]", "Process temp. [K]", "Speed [rpm]", "Torque [Nm]", "Wear [min]"]
        rows = [[name] + [f"{float(row[k]):.2f}" for k in ["mean_all", "std_all", "mean_failure", "mean_normal"]]
                for name, row in zip(names, descriptive)]
        return ("Descriptive statistics over all 10,000 records, before splitting. SD is the population standard deviation. These summaries are not used to fit preprocessing.",
                ["Measurement", "Mean", "SD", "Failure mean", "Normal mean"], rows,
                [1.55, 0.85, 0.85, 1.325, 1.325])
    raise ValueError(key)


def rewrite_footnotes(path):
    with ZipFile(path) as archive:
        info = archive.infolist()
        payload = {entry.filename: archive.read(entry.filename) for entry in info}
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    root = etree.fromstring(payload["word/footnotes.xml"])
    note2 = root.xpath("./w:footnote[@w:id='2']", namespaces=ns)[0]
    note3 = root.xpath("./w:footnote[@w:id='3']", namespaces=ns)[0]
    copyright_table = deepcopy(note3.find(qn("w:tbl")))
    for text in copyright_table.iter(qn("w:t")):
        if text.text:
            text.text = text.text.replace("© 2023", "© 2026")
    for note in [note2, note3]:
        for child in list(note):
            note.remove(child)

    def note_para(note, text, style):
        p = etree.SubElement(note, qn("w:p"))
        props = etree.SubElement(p, qn("w:pPr"))
        s = etree.SubElement(props, qn("w:pStyle"))
        s.set(qn("w:val"), style)
        r = etree.SubElement(p, qn("w:r"))
        etree.SubElement(r, qn("w:t")).text = text

    note_para(note2, "IHCAIS 2026: International Workshop on Intelligent Human-Centered AI Systems", "Proceedingstitle")
    note_para(note3, CONTENT["email"] + " (A. Bari)", "a4")
    note3.append(copyright_table)
    note_para(note3, "", "a4")
    payload["word/footnotes.xml"] = etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)
    with ZipFile(TEMPLATE) as original:
        original_styles = original.read("word/styles.xml")
    assert etree.tostring(etree.fromstring(original_styles), method="c14n") == etree.tostring(
        etree.fromstring(payload["word/styles.xml"]), method="c14n"
    ), "Template style definitions changed"
    payload["word/styles.xml"] = original_styles
    temp = path.with_suffix(".tmp.docx")
    with ZipFile(temp, "w") as out:
        for entry in info:
            out.writestr(entry, payload[entry.filename])
    temp.replace(path)


def build():
    plots()
    document = Document(TEMPLATE)
    for child in list(document._element.body):
        if child.tag != qn("w:sectPr"):
            document._element.body.remove(child)
    p = document.add_paragraph(CONTENT["title"], style="Title")
    footnote_ref(p, 2, "⋆")
    document.add_paragraph(CONTENT["author"], style="Author First Name")
    document.add_paragraph(CONTENT["affiliation"], style="University")
    document.add_paragraph("Abstract", style="Abstract Title")
    document.add_paragraph(CONTENT["abstract"], style="Abstract Text")
    document.add_paragraph("Keywords", style="Keywords title")
    p = document.add_paragraph(CONTENT["keywords"], style="Keywords words")
    footnote_ref(p, 3)
    table_num = figure_num = 0
    for kind, text in CONTENT["blocks"]:
        if kind == "h1":
            document.add_paragraph(text, style="Heading 1")
        elif kind == "h2":
            document.add_paragraph(text, style="Heading 2")
        elif kind == "p":
            document.add_paragraph(text, style="Normal")
        elif kind == "special":
            p = document.add_paragraph(text, style="Acknowledgements (Heading)")
            no_numbering(p)
        elif kind == "references":
            document.add_paragraph(text, style="References (Heading)")
            for reference in CONTENT["references"]:
                document.add_paragraph(reference, style="reference")
        elif kind == "appendix":
            document.add_paragraph(text, style="Appendix")
        elif kind == "table":
            table_num += 1
            caption, headers, rows, widths = table_spec(text)
            assert math.isclose(sum(widths), 5.9)
            add_table(document, table_num, caption, headers, rows, widths)
        elif kind == "figure":
            figure_num += 1
            p = document.add_paragraph(style="Figure")
            p.paragraph_format.keep_with_next = True
            p.add_run().add_picture(str(FIGURES / ("test_metrics.png" if text == "metrics" else "paired_bootstrap.png")), width=Inches(5.9))
            p = document.add_paragraph(f"Figure {figure_num}", style="Figure number")
            p.paragraph_format.keep_with_next = True
            caption = ("Test precision, recall, F1, and average precision for the three nontrivial policies. Values are measured on the same 3,001 records."
                       if text == "metrics" else
                       "Paired bootstrap ensemble-minus-logistic differences: dots show means and lines show percentile intervals. Positive cost differences favor logistic regression; positive differences for the other measures favor the ensemble. All intervals cross zero.")
            document.add_paragraph(caption, style="Figure caption")
        else:
            raise ValueError(kind)

    props = document.core_properties
    props.title = CONTENT["title"]
    props.author = CONTENT["author"]
    props.last_modified_by = CONTENT["author"]
    props.subject = "IHCAIS2026 conference manuscript adapted from CSE7942onl research-project work"
    props.keywords = CONTENT["keywords"]
    props.comments = ""
    props.language = "en-US"
    props.modified = datetime.now(timezone.utc)
    props.revision = 1
    document.save(OUTPUT)
    rewrite_footnotes(OUTPUT)

    with ZipFile(TEMPLATE) as original, ZipFile(OUTPUT) as result:
        assert result.testzip() is None
        assert original.read("word/styles.xml") == result.read("word/styles.xml"), "Template styles changed"
        ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        sections = [etree.fromstring(z.read("word/document.xml")).find(".//w:sectPr", ns) for z in [original, result]]
        for key in ["pgSz", "pgMar", "cols"]:
            assert sections[0].find("w:" + key, ns).attrib == sections[1].find("w:" + key, ns).attrib
        for name in ["word/document.xml", "word/footnotes.xml", "docProps/core.xml"]:
            text = result.read(name).decode()
            for placeholder in ["Ometov", "Jeusfeld", "DTESI", "© 2023", "A better way to format"]:
                assert placeholder not in text, (name, placeholder)
    metadata = {k: CONTENT[k] for k in ["title", "abstract", "author", "affiliation", "email", "keywords"]}
    metadata.update({"conference": "IHCAIS2026", "submission_url": "https://cmt3.research.microsoft.com/IHCAIS2026",
                     "country": "Kazakhstan", "files": [OUTPUT.name, OUTPUT.with_suffix('.pdf').name],
                     "status": "prepared_for_author_review"})
    assert len(metadata["abstract"]) <= 2000
    (ROOT / "submission_metadata.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n")
    (ROOT / "title_and_abstract.txt").write_text(CONTENT["title"] + "\n\n" + CONTENT["abstract"] + "\n")
    print(f"Built {OUTPUT.name}; abstract {len(CONTENT['abstract'])} characters; {table_num} tables; {figure_num} figures")


if __name__ == "__main__":
    build()
