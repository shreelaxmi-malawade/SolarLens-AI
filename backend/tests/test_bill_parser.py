
from services.bill_parser import BillParser


def test_complete_bill_extraction():

    text = """
    Billing Period: November 2026
    Electricity Usage: 25,000 kWh
    Total Amount Due: $4,250.00
    Peak Demand: 120 kW
    """

    result = BillParser.parse(text)

    fields = result["fields"]

    assert fields["consumption_kwh"] == 25000
    assert fields["bill_amount"] == 4250
    assert fields["peak_demand_kw"] == 120
    assert fields["billing_period"] == "November 2026"

    assert result["warnings"] == []


def test_missing_fields():

    text = "Electricity Usage: 25,000 kWh"

    result = BillParser.parse(text)

    assert result["fields"]["consumption_kwh"] == 25000
    assert result["fields"]["bill_amount"] is None
    assert result["fields"]["peak_demand_kw"] is None

    assert len(result["warnings"]) == 3


def test_conflicting_consumption_values():

    text = """
    Electricity Usage: 25,000 kWh
    Electricity Usage: 30,000 kWh
    """

    result = BillParser.parse(text)

    assert result["fields"]["consumption_kwh"] is None


def test_demand_unit_validation():

    text = "Peak Demand: 120 kWh"

    result = BillParser.parse(text)

    # kWh is energy, not power
    assert result["fields"]["peak_demand_kw"] is None
