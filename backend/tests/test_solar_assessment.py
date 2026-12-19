import pytest

from services.solar_assessment import SolarAssessment


def test_maximum_system_calculation():

    result = SolarAssessment.assess(
        usable_roof_area_m2=4978.2,
        consumption_kwh=25000
    )

    maximum = result["maximum_system"]

    assert maximum["panel_count"] == 1991

    assert maximum["capacity_kw_dc"] == pytest.approx(
        796.4
    )

    assert maximum["annual_generation_kwh"] == (
        pytest.approx(955680)
    )

    assert result["annual_demand_kwh"] == (
        pytest.approx(300000)
    )

    assert maximum["generation_demand_ratio_pct"] == (
        pytest.approx(318.56)
    )


def test_demand_matched_system():

    result = SolarAssessment.assess(
        usable_roof_area_m2=4978.2,
        consumption_kwh=25000
    )

    matched = result["demand_matched_system"]

    assert matched["target_panel_count"] == 625

    assert matched["suggested_capacity_kw_dc"] == (
        pytest.approx(250)
    )

    assert matched["required_roof_area_m2"] == (
        pytest.approx(1562.5)
    )

    assert matched["fits_on_roof"] is True

    assert result["status"] == (
        "annual_demand_match_possible"
    )


def test_insufficient_roof_capacity():

    result = SolarAssessment.assess(
        usable_roof_area_m2=100,
        consumption_kwh=25000
    )

    assert result["maximum_system"]["panel_count"] == 40

    assert result["demand_matched_system"][
        "fits_on_roof"
    ] is False

    assert result["demand_matched_system"][
        "suggested_panel_count"
    ] == 40

    assert result["status"] == (
        "partial_annual_demand_match"
    )


def test_zero_roof_area():

    result = SolarAssessment.assess(
        usable_roof_area_m2=0,
        consumption_kwh=25000
    )

    assert result["maximum_system"]["panel_count"] == 0

    assert result["maximum_system"][
        "annual_generation_kwh"
    ] == 0

    assert result["status"] == "insufficient_roof_area"


@pytest.mark.parametrize(
    "invalid_consumption",
    [0, -100, None, "invalid", float("nan")]
)
def test_invalid_consumption(invalid_consumption):

    with pytest.raises(ValueError):
        SolarAssessment.assess(
            usable_roof_area_m2=1000,
            consumption_kwh=invalid_consumption
        )


def test_invalid_panel_area():

    with pytest.raises(ValueError):
        SolarAssessment.assess(
            usable_roof_area_m2=1000,
            consumption_kwh=25000,
            panel_area_m2=0
        )