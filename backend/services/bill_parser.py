
import re


class BillParser:

    NUMBER = r"([0-9][0-9,]*(?:\.[0-9]+)?)"

    @staticmethod
    def _to_number(value):

        return float(value.replace(",", ""))

    @classmethod
    def _extract_number(cls, text, patterns):

        values = set()

        for pattern in patterns:

            matches = re.findall(
                pattern,
                text,
                flags=re.IGNORECASE
            )

            for match in matches:
                values.add(cls._to_number(match))

        # Avoid choosing arbitrarily between conflicting values
        if len(values) == 1:

            return values.pop()

        return None

    @classmethod
    def parse(cls, text):

        number = cls.NUMBER

        # Total electricity consumption
        consumption = cls._extract_number(
            text,
            [
                rf"(?:total\s+)?electricity\s+"
                rf"(?:usage|consumption)\s*[:=]?\s*"
                rf"{number}\s*kwh\b",

                rf"total\s+(?:energy\s+)?"
                rf"(?:usage|consumption)\s*[:=]?\s*"
                rf"{number}\s*kwh\b",

                rf"energy\s+usage\s*[:=]?\s*"
                rf"{number}\s*kwh\b"
            ]
        )

        # Total bill amount
        bill_amount = cls._extract_number(
            text,
            [
                rf"(?:total\s+amount\s+due|"
                rf"amount\s+due|"
                rf"total\s+charges|"
                rf"total\s+bill)\s*[:=]?\s*"
                rf"\$?\s*{number}"
            ]
        )

        # Peak electricity demand
        peak_demand = cls._extract_number(
            text,
            [
                rf"(?:peak\s+demand|"
                rf"maximum\s+demand|"
                rf"max\s+demand)\s*[:=]?\s*"
                rf"{number}\s*kw\b"
            ]
        )

        # Billing period
        billing_match = re.search(
            r"billing\s+period[ \t]*:?[ \t]*([^\r\n]+)",
            text,
            flags=re.IGNORECASE
        )

        billing_period = (
            billing_match.group(1).strip()
            if billing_match
            else None
        )

        fields = {
            "consumption_kwh": consumption,
            "bill_amount": bill_amount,
            "peak_demand_kw": peak_demand,
            "billing_period": billing_period
        }

        warnings = []

        for field_name, value in fields.items():

            if value is None:

                warnings.append(
                    f"{field_name} requires manual review."
                )

        return {
            "fields": fields,
            "warnings": warnings,
            "review_required": True
        }
