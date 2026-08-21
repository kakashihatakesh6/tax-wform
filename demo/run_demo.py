import os
import json
from generate_template import generate_templates
from burn_annotations import burn_annotations

# Define mock taxpayer data (matching the frontend datasets)
w9_data = {
  "taxpayer": {
    "legalName": "Nikhil Agarwal",
    "businessName": "Agarwal Tech Consulting LLC",
    "isSoleProprietor": True,
    "isCCorporation": False,
    "address": "456 Main St, Apt 2B",
    "location": {
      "city": "Boston, MA",
      "zip": "02108"
    },
    "ssn": "123456789",
    "ein": ""
  }
}

f1040_data = {
  "taxpayer": {
    "firstName": "Nikhil",
    "lastName": "Agarwal",
    "ssn": "987654321",
    "filingStatus": "single",
    "address": "789 Pine Ave",
    "location": {
      "city": "San Francisco, CA",
      "zip": "94103"
    },
    "financials": {
      "wages": 185200.00,
      "interest": 2350.40,
      "dividends": 920.00,
      "totalIncome": 188470.40,
      "agi": 188470.40
    }
  }
}

# Define the box annotations spec JSON structures
w9_spec = {
  "formMetadata": {
    "id": "irs_w9",
    "name": "Request for Taxpayer Identification",
    "version": "2025",
    "originalPageSize": { "width": 612, "height": 792 }
  },
  "annotations": [
    {
      "id": "w9_name",
      "label": "Legal Name",
      "pageNumber": 1,
      "bounds": { "x": 0.036, "y": 0.13, "width": 0.588, "height": 0.02 },
      "binding": { "path": "taxpayer.legalName" },
      "formatting": { "type": "text", "align": "left", "fontSize": 10, "case": "upper" }
    },
    {
      "id": "w9_biz_name",
      "label": "Business Name",
      "pageNumber": 1,
      "bounds": { "x": 0.036, "y": 0.173, "width": 0.588, "height": 0.02 },
      "binding": { "path": "taxpayer.businessName" },
      "formatting": { "type": "text", "align": "left", "fontSize": 10 }
    },
    {
      "id": "w9_class_sole",
      "label": "Sole Proprietor Chk",
      "pageNumber": 1,
      "bounds": { "x": 0.052, "y": 0.233, "width": 0.015, "height": 0.011 },
      "binding": { "path": "taxpayer.isSoleProprietor" },
      "formatting": { "type": "boolean" }
    },
    {
      "id": "w9_address",
      "label": "Street Address",
      "pageNumber": 1,
      "bounds": { "x": 0.036, "y": 0.327, "width": 0.588, "height": 0.02 },
      "binding": { "path": "taxpayer.address" },
      "formatting": { "type": "text", "align": "left", "fontSize": 10 }
    },
    {
      "id": "w9_city_state",
      "label": "City & ZIP",
      "pageNumber": 1,
      "bounds": { "x": 0.036, "y": 0.39, "width": 0.588, "height": 0.02 },
      "binding": { "path": "taxpayer.location.city" },
      "formatting": { "type": "text", "align": "left", "fontSize": 10 }
    },
    {
      "id": "w9_ssn",
      "label": "Social Security No",
      "pageNumber": 1,
      "bounds": { "x": 0.052, "y": 0.523, "width": 0.328, "height": 0.03 },
      "binding": { "path": "taxpayer.ssn" },
      "formatting": {
        "type": "ssn",
        "fontSize": 12,
        "combSpacing": { "enabled": True, "charCount": 9 }
      }
    },
    {
      "id": "w9_ein",
      "label": "Employer Id No",
      "pageNumber": 1,
      "bounds": { "x": 0.573, "y": 0.523, "width": 0.328, "height": 0.03 },
      "binding": { "path": "taxpayer.ein" },
      "formatting": {
        "type": "ein",
        "fontSize": 12,
        "combSpacing": { "enabled": True, "charCount": 9 }
      }
    }
  ]
}

f1040_spec = {
  "formMetadata": {
    "id": "irs_1040",
    "name": "Individual Income Tax Return",
    "version": "2025",
    "originalPageSize": { "width": 612, "height": 792 }
  },
  "annotations": [
    {
      "id": "f1040_first_name",
      "label": "First Name",
      "pageNumber": 1,
      "bounds": { "x": 0.036, "y": 0.142, "width": 0.463, "height": 0.02 },
      "binding": { "path": "taxpayer.firstName" },
      "formatting": { "type": "text", "align": "left", "fontSize": 10, "case": "upper" }
    },
    {
      "id": "f1040_last_name",
      "label": "Last Name",
      "pageNumber": 1,
      "bounds": { "x": 0.505, "y": 0.142, "width": 0.198, "height": 0.02 },
      "binding": { "path": "taxpayer.lastName" },
      "formatting": { "type": "text", "align": "left", "fontSize": 10, "case": "upper" }
    },
    {
      "id": "f1040_ssn",
      "label": "SSN Field",
      "pageNumber": 1,
      "bounds": { "x": 0.725, "y": 0.142, "width": 0.235, "height": 0.02 },
      "binding": { "path": "taxpayer.ssn" },
      "formatting": { "type": "ssn", "align": "center", "fontSize": 10 }
    },
    {
      "id": "f1040_address",
      "label": "Address Line",
      "pageNumber": 1,
      "bounds": { "x": 0.036, "y": 0.193, "width": 0.923, "height": 0.02 },
      "binding": { "path": "taxpayer.address" },
      "formatting": { "type": "text", "align": "left", "fontSize": 10 }
    },
    {
      "id": "f1040_city_state",
      "label": "City State ZIP",
      "pageNumber": 1,
      "bounds": { "x": 0.036, "y": 0.244, "width": 0.923, "height": 0.02 },
      "binding": { "path": "taxpayer.location.city" },
      "formatting": { "type": "text", "align": "left", "fontSize": 10 }
    },
    {
      "id": "f1040_wages",
      "label": "1a Wages",
      "pageNumber": 1,
      "bounds": { "x": 0.738, "y": 0.347, "width": 0.222, "height": 0.02 },
      "binding": { "path": "taxpayer.financials.wages" },
      "formatting": { "type": "currency", "align": "right", "fontSize": 9, "roundToWholeNumber": True }
    },
    {
      "id": "f1040_interest",
      "label": "2b Interest",
      "pageNumber": 1,
      "bounds": { "x": 0.738, "y": 0.398, "width": 0.222, "height": 0.02 },
      "binding": { "path": "taxpayer.financials.interest" },
      "formatting": { "type": "currency", "align": "right", "fontSize": 9, "roundToWholeNumber": True }
    },
    {
      "id": "f1040_total_income",
      "label": "Total Income",
      "pageNumber": 1,
      "bounds": { "x": 0.738, "y": 0.5, "width": 0.222, "height": 0.02 },
      "binding": { "path": "taxpayer.financials.totalIncome" },
      "formatting": { "type": "currency", "align": "right", "fontSize": 9, "roundToWholeNumber": True }
    }
  ]
}

def main():
    print("=== STARTING INSTEAD FORM ANNOTATION DEMO ===")
    os.makedirs("demo", exist_ok=True)
    
    # Save datasets and specs
    with open("demo/w9_data.json", "w") as f:
        json.dump(w9_data, f, indent=2)
    with open("demo/w9_spec.json", "w") as f:
        json.dump(w9_spec, f, indent=2)
    with open("demo/f1040_data.json", "w") as f:
        json.dump(f1040_data, f, indent=2)
    with open("demo/f1040_spec.json", "w") as f:
        json.dump(f1040_spec, f, indent=2)
        
    print("Wrote specification and mock dataset files to 'demo/'.")
    
    # 1. Compile blank templates
    print("\n1. Generating blank PDF templates...")
    generate_templates()
    
    # 2. Burn W-9 annotations
    print("\n2. Stamping annotations onto Form W-9...")
    burn_annotations("demo/w9_template.pdf", "demo/w9_spec.json", "demo/w9_data.json", "demo/w9_filled.pdf")
    
    # 3. Burn 1040 annotations
    print("\n3. Stamping annotations onto Form 1040...")
    burn_annotations("demo/f1040_template.pdf", "demo/f1040_spec.json", "demo/f1040_data.json", "demo/f1040_filled.pdf")
    
    print("\n=== DEMO SUCCESSFULLY RUN ===")
    print("Files created in 'demo/':")
    print(" - w9_filled.pdf  (Annotated W-9)")
    print(" - f1040_filled.pdf (Annotated 1040)")

if __name__ == "__main__":
    main()
