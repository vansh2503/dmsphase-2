package com.dms.demo.dto.response;

import lombok.Data;
import java.util.List;
import java.util.Map;

/**
 * Generic pivot/transpose report response.
 *
 * Structure:
 *   columns: ["Dealer", "Jan", "Feb", "Mar", ...]
 *   rows:    [
 *               { "Dealer": "Delhi", "Jan": 12, "Feb": 8, "Mar": 15 },
 *               { "Dealer": "Mumbai", "Jan": 5, "Feb": 11, "Mar": 9 }
 *            ]
 *
 * This row-to-column transformation is done in Java (in-memory),
 * not via SQL PIVOT — keeping it lightweight and DB-agnostic.
 */
@Data
public class PivotReportResponse {
    private String reportTitle;
    private String reportType;   // PIVOT | TIMESERIES | CROSSTAB
    private List<String> columns;
    private List<Map<String, Object>> rows;
    private Map<String, Object> totals;  // optional column totals row
}
