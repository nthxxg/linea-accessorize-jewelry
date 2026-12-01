#!/usr/bin/env python3
"""
edit-bao-cao-docx.py

Edit Bao-cao-DACN.docx XML directly to apply the structural changes required by
the giảng viên feedback. Uses Python `zipfile` (NOT python-docx) to preserve
rsid/comments/diagrams/media untouched.

Changes applied:
  1. footer3.xml: inject PAGE field (currently empty footer — verified grep PAGE=0).
  2. document.xml:
     - Insert new sectPr-only paragraph before MỞ ĐẦU → splits front matter into
       its own section with lowerRoman page numbering.
     - Modify sect#2 (@213941): explicit decimal format on existing pgNumType.
     - Modify sect#3 (@340291) and sect#4 (@1220295): remove `w:start="1"` →
       chapters continue page numbering instead of restarting at 1.
     - Insert "CHƯƠNG 6: KIỂM THỬ HỆ THỐNG" Heading1 + 5 Heading2 placeholder
       paragraphs before current CHƯƠNG 6 (Kết luận, offset 2316127).
     - Rename current "CHƯƠNG 6: KẾT LUẬN…" → "CHƯƠNG 7: KẾT LUẬN…".
     - Insert "3.X. Thiết kế API" Heading2 + 3 Heading3 placeholders at end of
       Chương 3 (just before Chương 4 paragraph at offset 1223938).
     - Insert "PHỤ LỤC A/B/C" Heading1 placeholders before "TÀI LIỆU THAM KHẢO"
       (offset 2338807).
  3. numbering.xml: add new abstractNum (id=109) + num (id=110) for custom
     "Chương %1:" multilevel numbering. Defined but NOT auto-linked to
     Heading1/2/3 — user can apply via Word UI if desired.
  4. styles.xml: add `Heading1Unnumbered` style (clone of Heading1 without
     numbering link). User applies to MỞ ĐẦU/MỤC LỤC/LỜI…/KẾT LUẬN/TÀI LIỆU
     THAM KHẢO/PHỤ LỤC paragraphs.

Output:
  /Users/mista/src/linea-accessorize-jewelry/my-word-report/Bao-cao-DACN.EDITED.docx

Validation: prints assertion results after each step. Aborts (no write) on
mismatch.
"""

import io
import os
import re
import shutil
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path("/Users/mista/src/linea-accessorize-jewelry/my-word-report")
SRC = ROOT / "Bao-cao-DACN.docx"
DST = ROOT / "Bao-cao-DACN.EDITED.docx"
BACKUP_ORIG = ROOT / "backup" / "Bao-cao-DACN.ORIG.docx"

assert SRC.exists(), f"Source not found: {SRC}"
assert BACKUP_ORIG.exists(), f"Backup not found: {BACKUP_ORIG} — run backup step first"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def assert_count(haystack: bytes, needle: bytes, expected: int, label: str):
    """Assert needle appears exactly `expected` times in haystack."""
    actual = haystack.count(needle)
    assert actual == expected, (
        f"[ASSERT FAIL] {label}: expected {expected} occurrences of "
        f"{needle[:60]!r}..., got {actual}"
    )
    print(f"  [ok] {label}: {actual} occurrence(s) as expected")


def replace_once(data: bytes, old: bytes, new: bytes, label: str) -> bytes:
    """Replace `old` with `new` exactly once. Abort if multiple matches."""
    count = data.count(old)
    assert count == 1, f"[ASSERT FAIL] {label}: old pattern appears {count} times, want 1"
    out = data.replace(old, new, 1)
    print(f"  [ok] {label}: 1 replacement applied (delta {len(new)-len(old):+d} bytes)")
    return out


# ---------------------------------------------------------------------------
# Edit 1: footer3.xml — add PAGE field
# ---------------------------------------------------------------------------

def edit_footer3(footer_xml: bytes) -> bytes:
    """Replace the body of footer3.xml's <w:p> with a centered PAGE field."""
    # Verify currently empty (no PAGE field)
    assert b"PAGE" not in footer_xml, "footer3.xml already contains PAGE field"

    # Find the (single) <w:p ...></w:p> and replace its content with our field paragraph.
    # Look for <w:p ...>...</w:p> pattern.
    m = re.search(rb"<w:p\b[^>]*>.*?</w:p>", footer_xml, re.DOTALL)
    assert m, "No <w:p> found in footer3.xml"
    print(f"  [info] footer3 existing <w:p> length: {m.end() - m.start()}")

    new_p = (
        b'<w:p w14:paraId="11111111" w14:textId="22222222" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Footer"/><w:jc w:val="center"/></w:pPr>'
        b'<w:r><w:fldChar w:fldCharType="begin"/></w:r>'
        b'<w:r><w:instrText xml:space="preserve"> PAGE \\* MERGEFORMAT </w:instrText></w:r>'
        b'<w:r><w:fldChar w:fldCharType="separate"/></w:r>'
        b'<w:r><w:t>1</w:t></w:r>'
        b'<w:r><w:fldChar w:fldCharType="end"/></w:r>'
        b'</w:p>'
    )
    result = footer_xml[: m.start()] + new_p + footer_xml[m.end():]
    assert_count(result, b"PAGE", 1, "footer3 PAGE field count")
    return result


# ---------------------------------------------------------------------------
# Edit 2: document.xml — sectPr changes + content insertions
# ---------------------------------------------------------------------------

# Marker strings for locating paragraphs (uses literal heading text in <w:t>)
# Each marker is part of a known paragraph. We anchor to the <w:t> text and
# expand back to the enclosing <w:p ...>.

def find_paragraph_containing(data: bytes, anchor_bytes: bytes, occurrence: int = 0) -> tuple[int, int]:
    """Return (p_start, p_end) of the paragraph containing the `occurrence`-th
    `anchor_bytes` substring."""
    positions = [m.start() for m in re.finditer(re.escape(anchor_bytes), data)]
    assert len(positions) > occurrence, (
        f"Need occurrence #{occurrence} of {anchor_bytes[:40]!r}, found only {len(positions)}"
    )
    idx = positions[occurrence]
    p_start = max(data.rfind(b"<w:p ", 0, idx), data.rfind(b"<w:p>", 0, idx))
    p_end = data.find(b"</w:p>", idx) + len(b"</w:p>")
    return p_start, p_end


def edit_document(doc_xml: bytes) -> bytes:
    print("\n=== Edit document.xml ===")
    data = doc_xml

    # ----- Edit 2a: Insert sectPr before MỞ ĐẦU paragraph (Roman section break)
    print("\n[2a] Insert sectPr (lowerRoman) before MỞ ĐẦU paragraph")
    # Anchor: the FIRST occurrence of "MỞ ĐẦU" text - this is the Heading1
    # paragraph (the second occurrence is inside the TOC field rendering).
    moDau_bytes = "MỞ ĐẦU".encode("utf-8")
    p_start, p_end = find_paragraph_containing(data, moDau_bytes, occurrence=0)
    print(f"  [info] MỞ ĐẦU paragraph at {p_start}-{p_end}")

    new_sectpr_paragraph = (
        b'<w:p w14:paraId="33333333" w14:textId="44444444" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:sectPr w:rsidSect="00E75B21">'
        b'<w:footerReference w:type="default" r:id="rId11"/>'
        b'<w:pgSz w:w="11909" w:h="16834" w:code="9"/>'
        b'<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" '
        b'w:header="720" w:footer="720" w:gutter="0"/>'
        b'<w:pgNumType w:fmt="lowerRoman" w:start="1"/>'
        b'<w:cols w:space="720"/>'
        b'<w:docGrid w:linePitch="360"/>'
        b'</w:sectPr></w:pPr>'
        b'</w:p>'
    )
    data = data[:p_start] + new_sectpr_paragraph + data[p_start:]
    print(f"  [ok] inserted sectPr paragraph (+{len(new_sectpr_paragraph)} bytes)")

    # ----- Edit 2b: Modify sect#2 — explicit decimal format
    # sect#2 was at @213941 in original; offset shifted by insert above.
    # Find by pattern: footerReference rId11 + start=1 without fmt.
    print("\n[2b] Modify sect#2 (after MỞ ĐẦU): set explicit decimal")
    # The original sect#2 sectPr is the one containing both footerRef rId11 AND
    # `<w:pgNumType w:start="1"/>` (no fmt). There were 2 sectPrs with start=1
    # in the original (sect#2, #3, #4). #2 had footerRef rId11.
    old_sect2 = (
        b'<w:footerReference w:type="default" r:id="rId11"/>'
        b'<w:pgSz w:w="11909" w:h="16834" w:code="9"/>'
        b'<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" '
        b'w:header="720" w:footer="720" w:gutter="0"/>'
        b'<w:pgNumType w:start="1"/>'
    )
    new_sect2 = (
        b'<w:footerReference w:type="default" r:id="rId11"/>'
        b'<w:pgSz w:w="11909" w:h="16834" w:code="9"/>'
        b'<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" '
        b'w:header="720" w:footer="720" w:gutter="0"/>'
        b'<w:pgNumType w:fmt="decimal" w:start="1"/>'
    )
    sect2_count = data.count(old_sect2)
    print(f"  [info] sect#2 candidate (with footerRef rId11) occurrences: {sect2_count}")
    if sect2_count == 1:
        data = data.replace(old_sect2, new_sect2, 1)
        print("  [ok] sect#2 pgNumType: added explicit decimal fmt")
    else:
        # The new sectPr we just inserted also matches the rId11 pattern. Be specific:
        # original sect#2 is the one whose pgNumType lacks fmt. Try without footerRef anchor.
        # In the new sectPr we inserted, pgNumType has `w:fmt="lowerRoman"`, so won't match `<w:pgNumType w:start="1"/>`.
        narrow_old = b'<w:pgNumType w:start="1"/>'
        narrow_count = data.count(narrow_old)
        # sect#2, #3, #4 all had this — but we want to change ALL of them.
        # Apply policy: sect#2 gets explicit decimal+start=1, sect#3/#4 get decimal+continuous (no start).
        # Since sect#2 has fooRef rId11, we needed bigger pattern. The earlier old_sect2 should match exactly once.
        # If count=0, sect#2's surrounding structure differs from assumed. Investigate.
        print(f"  [warn] narrow `<w:pgNumType w:start='1'/>` count: {narrow_count} — falling back")
        # We expected 3 in original (sect#2, #3, #4). With our prior insert (no `w:start="1"` for fmt only),
        # narrow count should still be 3.
        assert narrow_count == 3, f"unexpected narrow count {narrow_count}"
        # Replace FIRST occurrence (sect#2) with explicit decimal+start=1.
        replacement_decimal_start1 = b'<w:pgNumType w:fmt="decimal" w:start="1"/>'
        idx = data.find(narrow_old)
        data = data[:idx] + replacement_decimal_start1 + data[idx + len(narrow_old):]
        print("  [ok] sect#2 (first narrow match): replaced with decimal+start=1")

    # ----- Edit 2c: sect#3, #4 — change `start="1"` to continuous (decimal, no start)
    print("\n[2c] sect#3 and sect#4: remove start='1' for continuous numbering")
    narrow_old = b'<w:pgNumType w:start="1"/>'
    remaining_count = data.count(narrow_old)
    print(f"  [info] remaining narrow `<w:pgNumType w:start='1'/>`: {remaining_count}")
    assert remaining_count == 2, f"expected 2 remaining (sect#3 + sect#4), got {remaining_count}"
    decimal_continuous = b'<w:pgNumType w:fmt="decimal"/>'
    data = data.replace(narrow_old, decimal_continuous)
    print(f"  [ok] replaced {remaining_count} occurrences with continuous decimal")

    # ----- Edit 2d: Insert new "CHƯƠNG 6: KIỂM THỬ HỆ THỐNG" + 5 Heading2 sub-headings
    print("\n[2d] Insert new Ch6 Kiểm thử block (and rename existing CHƯƠNG 6 → CHƯƠNG 7)")
    # Locate the empty paragraph just before current CHƯƠNG 6 (offset 2315585 in
    # original). It serves as a clean insertion point. Use anchor "CHƯƠNG 6"
    # text — the LAST occurrence is in the body Heading1 (other occurrence in TOC).
    chuong6_bytes = "CHƯƠNG 6".encode("utf-8")
    ch6_positions = [m.start() for m in re.finditer(re.escape(chuong6_bytes), data)]
    print(f"  [info] 'CHƯƠNG 6' positions: {ch6_positions}")
    # The LAST occurrence is the body heading
    ch6_body_idx = ch6_positions[-1]
    ch6_p_start = max(data.rfind(b"<w:p ", 0, ch6_body_idx), data.rfind(b"<w:p>", 0, ch6_body_idx))
    print(f"  [info] CHƯƠNG 6 (Kết luận) paragraph starts at {ch6_p_start}")

    new_ch6_block = (
        # CHƯƠNG 6: KIỂM THỬ HỆ THỐNG
        b'<w:p w14:paraId="55555501" w14:textId="55555502" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading1"/></w:pPr>'
        b'<w:r><w:t>CH\xc6\xaf\xc6\xa0NG 6: KI\xe1\xbb\x82M TH\xe1\xbb\xac H\xe1\xbb\x86 TH\xe1\xbb\x90NG</w:t></w:r>'
        b'</w:p>'
        # 6.1 Chiến lược kiểm thử
        b'<w:p w14:paraId="55555503" w14:textId="55555504" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading2"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">6.1. Chi\xe1\xba\xbfn l\xc6\xb0\xe1\xbb\xa3c ki\xe1\xbb\x83m th\xe1\xbb\xad</w:t></w:r>'
        b'</w:p>'
        # 6.2 Phạm vi và mapping TC ↔ Requirement
        b'<w:p w14:paraId="55555505" w14:textId="55555506" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading2"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">6.2. Ph\xe1\xba\xa1m vi v\xc3\xa0 ma tr\xe1\xba\xadn t\xc3\xa1nh\xc3\xa1nh test case v\xe1\xbb\x9bi y\xc3\xaau c\xe1\xba\xa7u</w:t></w:r>'
        b'</w:p>'
        # 6.3 Tổng quan 116 test case
        b'<w:p w14:paraId="55555507" w14:textId="55555508" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading2"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">6.3. T\xe1\xbb\x95ng quan 116 test case theo module</w:t></w:r>'
        b'</w:p>'
        # 6.4 Báo cáo kết quả Pass/Fail
        b'<w:p w14:paraId="55555509" w14:textId="5555550a" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading2"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">6.4. B\xc3\xa1o c\xc3\xa1o k\xe1\xba\xbft qu\xe1\xba\xa3 Pass/Fail</w:t></w:r>'
        b'</w:p>'
        # 6.5 Defect log và xử lý lỗi
        b'<w:p w14:paraId="5555550b" w14:textId="5555550c" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading2"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">6.5. Defect log v\xc3\xa0 x\xe1\xbb\xad l\xc3\xbd l\xe1\xbb\x97i</w:t></w:r>'
        b'</w:p>'
    )
    data = data[:ch6_p_start] + new_ch6_block + data[ch6_p_start:]
    print(f"  [ok] inserted Ch6 Kiểm thử block (+{len(new_ch6_block)} bytes)")

    # Now rename the existing "CHƯƠNG 6" (now further down in data) to "CHƯƠNG 7"
    # The text is inside one <w:t>...</w:t> run. Locate by exact bytes.
    # Find ALL occurrences of "CHƯƠNG 6" — there were 2 in body Heading1 areas
    # (TOC + heading), now plus 1 in our new block ("CHƯƠNG 6: KIỂM THỬ").
    chuong6_positions_after_insert = [m.start() for m in re.finditer(re.escape(chuong6_bytes), data)]
    print(f"  [info] 'CHƯƠNG 6' positions after insert: {chuong6_positions_after_insert}")
    # The LAST occurrence MUST be the body Kết luận heading because:
    #   - 1st: TOC field render (unchanged offset ~121385)
    #   - 2nd: our newly inserted block (within ch6_p_start..ch6_p_start+1342)
    #   - 3rd: the body Kết luận (shifted by +1342 from original ~2317042)
    last_idx = chuong6_positions_after_insert[-1]
    # Sanity: it must be AFTER the new block end
    new_block_end = ch6_p_start + len(new_ch6_block)
    assert last_idx > new_block_end, (
        f"last CHƯƠNG 6 idx {last_idx} <= new block end {new_block_end} — body heading position wrong"
    )
    # Rename CHƯƠNG 6 → CHƯƠNG 7 at this specific position
    data = data[:last_idx] + b"CH\xc6\xaf\xc6\xa0NG 7" + data[last_idx + len(chuong6_bytes):]
    print(f"  [ok] renamed body 'CHƯƠNG 6' (idx {last_idx}) → 'CHƯƠNG 7'")

    # ----- Edit 2e: Insert "3.X Thiết kế API" block at end of Chương 3
    print("\n[2e] Insert 'Thiết kế API' block at end of Chương 3")
    # Insertion point: just before the paragraph containing CHƯƠNG 4 heading
    # (the LAST occurrence of "CHƯƠNG 4" is the body Heading1).
    chuong4_bytes = "CHƯƠNG 4".encode("utf-8")
    ch4_positions = [m.start() for m in re.finditer(re.escape(chuong4_bytes), data)]
    print(f"  [info] 'CHƯƠNG 4' positions: {ch4_positions}")
    ch4_body_idx = ch4_positions[-1]
    ch4_p_start = max(data.rfind(b"<w:p ", 0, ch4_body_idx), data.rfind(b"<w:p>", 0, ch4_body_idx))
    print(f"  [info] CHƯƠNG 4 paragraph starts at {ch4_p_start}")

    api_block = (
        # 3.X Thiết kế API
        b'<w:p w14:paraId="66666601" w14:textId="66666602" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading2"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">3.4. Thi\xe1\xba\xbft k\xe1\xba\xbf API</w:t></w:r>'
        b'</w:p>'
        # 3.X.1 Tổng quan kiến trúc REST API
        b'<w:p w14:paraId="66666603" w14:textId="66666604" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading3"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">3.4.1. T\xe1\xbb\x95ng quan ki\xe1\xba\xbfn tr\xc3\xbac REST API</w:t></w:r>'
        b'</w:p>'
        # 3.X.2 Authentication, Authorization và Conventions
        b'<w:p w14:paraId="66666605" w14:textId="66666606" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading3"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">3.4.2. Authentication, Authorization v\xc3\xa0 quy \xc6\xb0\xe1\xbb\x9bc API</w:t></w:r>'
        b'</w:p>'
        # 3.X.3 Danh sách 160 endpoint (chi tiết xem Phụ lục C)
        b'<w:p w14:paraId="66666607" w14:textId="66666608" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading3"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">3.4.3. Danh s\xc3\xa1ch endpoint ph\xc3\xa2n nh\xc3\xb3m theo module (chi ti\xe1\xba\xbft xem Ph\xe1\xbb\xa5 l\xe1\xbb\xa5c C)</w:t></w:r>'
        b'</w:p>'
    )
    data = data[:ch4_p_start] + api_block + data[ch4_p_start:]
    print(f"  [ok] inserted Thiết kế API block (+{len(api_block)} bytes)")

    # ----- Edit 2f: Insert 3 Phụ lục headings before TÀI LIỆU THAM KHẢO
    print("\n[2f] Insert 3 Phụ lục Heading1 paragraphs before TÀI LIỆU THAM KHẢO")
    tltk_bytes = "TÀI LIỆU THAM KHẢO".encode("utf-8")
    tltk_positions = [m.start() for m in re.finditer(re.escape(tltk_bytes), data)]
    print(f"  [info] 'TÀI LIỆU THAM KHẢO' positions: {tltk_positions}")
    # LAST occurrence is the body heading
    tltk_idx = tltk_positions[-1]
    tltk_p_start = max(data.rfind(b"<w:p ", 0, tltk_idx), data.rfind(b"<w:p>", 0, tltk_idx))
    print(f"  [info] TÀI LIỆU THAM KHẢO paragraph starts at {tltk_p_start}")

    appendix_block = (
        # PHỤ LỤC A
        b'<w:p w14:paraId="77777701" w14:textId="77777702" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading1"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">PH\xe1\xbb\xa4 L\xe1\xbb\xa4C A: \xc4\x90\xe1\xba\xb7c t\xe1\xba\xa3 chi ti\xe1\xba\xbft 39 Use Case</w:t></w:r>'
        b'</w:p>'
        # PHỤ LỤC B
        b'<w:p w14:paraId="77777703" w14:textId="77777704" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading1"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">PH\xe1\xbb\xa4 L\xe1\xbb\xa4C B: B\xe1\xba\xa3ng chi ti\xe1\xba\xbft 116 Test Case</w:t></w:r>'
        b'</w:p>'
        # PHỤ LỤC C
        b'<w:p w14:paraId="77777705" w14:textId="77777706" w:rsidR="00000000" w:rsidRDefault="00000000">'
        b'<w:pPr><w:pStyle w:val="Heading1"/></w:pPr>'
        b'<w:r><w:t xml:space="preserve">PH\xe1\xbb\xa4 L\xe1\xbb\xa4C C: API Specification (160 endpoints)</w:t></w:r>'
        b'</w:p>'
    )
    data = data[:tltk_p_start] + appendix_block + data[tltk_p_start:]
    print(f"  [ok] inserted 3 Phụ lục paragraphs (+{len(appendix_block)} bytes)")

    return data


# ---------------------------------------------------------------------------
# Edit 3: numbering.xml — add new abstractNum + num
# ---------------------------------------------------------------------------

def edit_numbering(numbering_xml: bytes) -> bytes:
    print("\n=== Edit numbering.xml ===")
    # New abstractNum (id=109) and new num (id=110)
    # Use abstractNumId=109 (next available after existing 0-108)
    new_abstract_num = (
        b'<w:abstractNum w:abstractNumId="109" '
        b'w15:restartNumberingAfterBreak="0">'
        b'<w:multiLevelType w:val="multilevel"/>'
        b'<w:lvl w:ilvl="0">'
        b'<w:start w:val="1"/><w:numFmt w:val="decimal"/>'
        b'<w:suff w:val="space"/>'
        b'<w:lvlText w:val="Ch\xc6\xb0\xc6\xa1ng %1:"/>'
        b'<w:lvlJc w:val="left"/>'
        b'<w:pPr><w:ind w:left="0" w:firstLine="0"/></w:pPr>'
        b'</w:lvl>'
        b'<w:lvl w:ilvl="1">'
        b'<w:start w:val="1"/><w:numFmt w:val="decimal"/><w:isLgl/>'
        b'<w:suff w:val="space"/>'
        b'<w:lvlText w:val="%1.%2."/>'
        b'<w:lvlJc w:val="left"/>'
        b'<w:pPr><w:ind w:left="0" w:firstLine="0"/></w:pPr>'
        b'</w:lvl>'
        b'<w:lvl w:ilvl="2">'
        b'<w:start w:val="1"/><w:numFmt w:val="decimal"/><w:isLgl/>'
        b'<w:suff w:val="space"/>'
        b'<w:lvlText w:val="%1.%2.%3."/>'
        b'<w:lvlJc w:val="left"/>'
        b'<w:pPr><w:ind w:left="0" w:firstLine="0"/></w:pPr>'
        b'</w:lvl>'
        b'</w:abstractNum>'
    )
    new_num = b'<w:num w:numId="110"><w:abstractNumId w:val="109"/></w:num>'

    # Insert abstractNum just before first <w:num>
    first_num = numbering_xml.find(b"<w:num ")
    assert first_num > 0, "No <w:num> found in numbering.xml"
    print(f"  [info] first <w:num> at {first_num}")

    data = numbering_xml[:first_num] + new_abstract_num + numbering_xml[first_num:]

    # Insert new num just before </w:numbering>
    closing_tag = b"</w:numbering>"
    idx = data.find(closing_tag)
    assert idx > 0, "No </w:numbering> closing tag found"
    data = data[:idx] + new_num + data[idx:]

    print(f"  [ok] added abstractNum id=109 (+{len(new_abstract_num)} bytes) and num id=110 (+{len(new_num)} bytes)")
    assert b'w:abstractNumId="109"' in data, "abstractNum id=109 not present after edit"
    assert b'w:numId="110"' in data, "num id=110 not present after edit"
    return data


# ---------------------------------------------------------------------------
# Edit 4: styles.xml — add Heading1Unnumbered style
# ---------------------------------------------------------------------------

def edit_styles(styles_xml: bytes) -> bytes:
    print("\n=== Edit styles.xml ===")
    # Verify Heading1Unnumbered doesn't already exist
    assert b'w:styleId="Heading1Unnumbered"' not in styles_xml, "Heading1Unnumbered already exists"

    new_style = (
        b'<w:style w:type="paragraph" w:styleId="Heading1Unnumbered">'
        b'<w:name w:val="Heading 1 Unnumbered"/>'
        b'<w:basedOn w:val="Heading1"/>'
        b'<w:next w:val="Normal"/>'
        b'<w:uiPriority w:val="9"/>'
        b'<w:qFormat/>'
        b'<w:pPr>'
        b'<w:numPr><w:ilvl w:val="0"/><w:numId w:val="0"/></w:numPr>'
        b'<w:jc w:val="center"/>'
        b'<w:outlineLvl w:val="0"/>'
        b'</w:pPr>'
        b'</w:style>'
    )

    closing = b"</w:styles>"
    idx = styles_xml.find(closing)
    assert idx > 0, "</w:styles> not found"
    result = styles_xml[:idx] + new_style + styles_xml[idx:]
    print(f"  [ok] added Heading1Unnumbered style (+{len(new_style)} bytes)")
    return result


# ---------------------------------------------------------------------------
# ZIP pack/unpack
# ---------------------------------------------------------------------------

def main():
    print(f"Reading {SRC} ({SRC.stat().st_size} bytes)")
    with zipfile.ZipFile(SRC, "r") as zin:
        entries = []
        for info in zin.infolist():
            data = zin.read(info.filename)
            entries.append((info, data))

    print(f"Read {len(entries)} entries")

    # Find and edit specific entries
    edited = {}
    for info, data in entries:
        name = info.filename
        if name == "word/footer3.xml":
            print(f"\n=== Edit {name} ===")
            edited[name] = edit_footer3(data)
        elif name == "word/document.xml":
            edited[name] = edit_document(data)
        elif name == "word/numbering.xml":
            edited[name] = edit_numbering(data)
        elif name == "word/styles.xml":
            edited[name] = edit_styles(data)

    print(f"\n=== Validation: XML parse on each edited file ===")
    for name, content in edited.items():
        try:
            ET.fromstring(content)
            print(f"  [ok] {name}: well-formed XML ({len(content)} bytes)")
        except ET.ParseError as e:
            print(f"  [FAIL] {name}: XML parse error: {e}")
            sys.exit(1)

    # Write output zip, preserving original entry order
    print(f"\n=== Writing {DST} ===")
    if DST.exists():
        DST.unlink()
    with zipfile.ZipFile(DST, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zout:
        for info, data in entries:
            name = info.filename
            content = edited.get(name, data)
            # Preserve compression type per entry
            new_info = zipfile.ZipInfo(filename=name, date_time=(1980, 1, 1, 0, 0, 0))
            new_info.compress_type = info.compress_type
            new_info.external_attr = info.external_attr
            zout.writestr(new_info, content)

    print(f"\n=== Final validation ===")
    # 1. zipfile.testzip()
    with zipfile.ZipFile(DST, "r") as zout:
        bad = zout.testzip()
        assert bad is None, f"Bad CRC in entry: {bad}"
        print(f"  [ok] zipfile testzip: all CRCs valid")

        # 2. Sanity grep
        doc = zout.read("word/document.xml")
        assert b"lowerRoman" in doc, "lowerRoman missing in document.xml"
        print(f"  [ok] lowerRoman present in document.xml")
        assert doc.count(b"<w:pgNumType w:start=\"1\"/>") == 0, "old start=1 still present"
        print(f"  [ok] no obsolete <w:pgNumType w:start=\"1\"/> remaining")

        footer = zout.read("word/footer3.xml")
        assert b"PAGE" in footer, "PAGE not added to footer3"
        print(f"  [ok] footer3 has PAGE field")

        styles = zout.read("word/styles.xml")
        assert b"Heading1Unnumbered" in styles, "Heading1Unnumbered missing"
        print(f"  [ok] Heading1Unnumbered style added")

        numbering = zout.read("word/numbering.xml")
        assert b'w:abstractNumId="109"' in numbering, "abstractNum 109 missing"
        assert b'w:numId="110"' in numbering, "num 110 missing"
        print(f"  [ok] numbering.xml has abstractNum 109 + num 110")

        # Verify CHƯƠNG 6: KIỂM THỬ HỆ THỐNG inserted
        assert "KIỂM THỬ HỆ THỐNG".encode("utf-8") in doc, "Ch6 Kiểm thử heading missing"
        print(f"  [ok] Chương 6 Kiểm thử heading present")

        # Verify CHƯƠNG 7 (renamed from 6) present
        assert "CHƯƠNG 7".encode("utf-8") in doc, "CHƯƠNG 7 (renamed Kết luận) missing"
        print(f"  [ok] CHƯƠNG 7 present (rename verified)")

        # Verify Phụ lục headings
        for label in ["PHỤ LỤC A", "PHỤ LỤC B", "PHỤ LỤC C"]:
            assert label.encode("utf-8") in doc, f"{label} missing"
        print(f"  [ok] All 3 Phụ lục headings present")

        # Verify 3.4 API design
        assert "3.4. Thiết kế API".encode("utf-8") in doc, "3.4 Thiết kế API missing"
        print(f"  [ok] 3.4 Thiết kế API heading present")

    src_size = SRC.stat().st_size
    dst_size = DST.stat().st_size
    delta_kb = (dst_size - src_size) / 1024
    print(f"\n=== Done ===")
    print(f"  Source: {src_size} bytes")
    print(f"  Output: {dst_size} bytes")
    print(f"  Delta:  {delta_kb:+.1f} KB")
    print(f"  File:   {DST}")


if __name__ == "__main__":
    main()
