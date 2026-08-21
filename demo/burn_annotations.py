import json
import os
import io
from datetime import datetime
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
import pypdf

def resolve_path(data, path):
    if not path:
        return None
    parts = path.replace('[', '.').replace(']', '').split('.')
    acc = data
    for part in parts:
        if not part:
            continue
        if isinstance(acc, list):
            try:
                acc = acc[int(part)]
            except (ValueError, IndexError):
                return None
        elif isinstance(acc, dict):
            acc = acc.get(part)
        else:
            return None
    return acc

def format_value(value, formatting):
    if value is None:
        return ""
    
    val_type = formatting.get("type", "text")
    if val_type == "boolean":
        return "X" if value else ""
        
    val_str = str(value)
    
    if val_type == "currency":
        try:
            num = float(val_str)
        except ValueError:
            num = 0.0
        if formatting.get("roundToWholeNumber", False):
            return f"${round(num):,}"
        return f"${num:,.2f}"
        
    if val_type in ["ssn", "ein"]:
        clean = "".join(filter(str.isdigit, val_str))
        comb = formatting.get("combSpacing", {})
        if comb.get("enabled", False):
            return clean
        if val_type == "ssn" and len(clean) == 9:
            return f"{clean[:3]}-{clean[3:5]}-{clean[5:]}"
        elif val_type == "ein" and len(clean) == 9:
            return f"{clean[:2]}-{clean[2:]}"
        return clean
        
    if val_type == "date":
        try:
            for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%Y-%m-%dT%H:%M:%S", "%d/%m/%Y"):
                try:
                    dt = datetime.strptime(val_str.split('T')[0], fmt)
                    date_format = formatting.get("dateFormat")
                    if date_format == "YYYY-MM-DD":
                        return dt.strftime("%Y-%m-%d")
                    elif date_format == "MMDDYYYY":
                        return dt.strftime("%m%d%Y")
                    else:
                        return dt.strftime("%m/%d/%Y")
                except ValueError:
                    continue
        except Exception:
            pass
            
    if formatting.get("case") == "upper":
        val_str = val_str.upper()
    elif formatting.get("case") == "lower":
        val_str = val_str.lower()
        
    return val_str

def burn_annotations(pdf_template_path, spec_path, data_path, output_path):
    # Load inputs
    with open(spec_path, 'r') as f:
        spec = json.load(f)
    with open(data_path, 'r') as f:
        data = json.load(f)
        
    reader = pypdf.PdfReader(pdf_template_path)
    writer = pypdf.PdfWriter()
    
    # We will write text to a temporary reportlab canvas, overlaying page by page
    for page_idx, page in enumerate(reader.pages):
        page_width = float(page.mediabox.width)
        page_height = float(page.mediabox.height)
        
        # Create in-memory buffer to build overlay PDF
        pdf_buffer = io.BytesIO()
        c = canvas.Canvas(pdf_buffer, pagesize=(page_width, page_height))
        
        # Filter annotations on this page
        page_ann = [a for a in spec.get("annotations", []) if a.get("pageNumber") == page_idx + 1]
        
        for ann in page_ann:
            bounds = ann["bounds"]
            binding = ann["binding"]
            formatting = ann["formatting"]
            
            raw_val = resolve_path(data, binding["path"])
            if raw_val is None:
                raw_val = binding.get("defaultValue", "")
                
            text = format_value(raw_val, formatting)
            if not text:
                continue
                
            # Translate normalized coords (0-1) to page coordinates (Reportlab: y=0 is bottom)
            x = bounds["x"] * page_width
            y = (1.0 - bounds["y"] - bounds["height"]) * page_height
            w = bounds["width"] * page_width
            h = bounds["height"] * page_height
            
            font_size = formatting.get("fontSize", 10)
            c.setFont("Helvetica-Bold", font_size)
            c.setFillColor(HexColor("#0f172a")) # Premium charcoal/black color
            
            # Draw spacing adjustments (Comb structure)
            comb = formatting.get("combSpacing", {})
            if comb.get("enabled", False) and comb.get("charCount"):
                char_limit = comb["charCount"]
                step = w / char_limit
                clean_text = text.replace(" ", "")
                
                for i in range(min(len(clean_text), char_limit)):
                    char = clean_text[i]
                    char_w = c.stringWidth(char, "Helvetica-Bold", font_size)
                    cx = x + (i * step) + (step - char_w) / 2
                    cy = y + (h - font_size) / 2
                    c.drawString(cx, cy, char)
            else:
                align = formatting.get("align", "left")
                text_w = c.stringWidth(text, "Helvetica-Bold", font_size)
                
                draw_x = x + 2
                if align == "center":
                    draw_x = x + (w - text_w) / 2
                elif align == "right":
                    draw_x = x + w - text_w - 2
                    
                draw_y = y + (h - font_size) / 2
                c.drawString(draw_x, draw_y, text)
                
        c.save()
        pdf_buffer.seek(0)
        
        # Merge overlays
        overlay_reader = pypdf.PdfReader(pdf_buffer)
        if len(overlay_reader.pages) > 0:
            page.merge_page(overlay_reader.pages[0])
            
        writer.add_page(page)
        
    with open(output_path, "wb") as f_out:
        writer.write(f_out)
    print(f"Burned annotations. Generated: {output_path}")

if __name__ == "__main__":
    # Test execution
    burn_annotations("demo/w9_template.pdf", "demo/w9_spec.json", "demo/w9_data.json", "demo/w9_filled.pdf")
