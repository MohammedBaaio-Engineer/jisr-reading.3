Option Explicit

Private Sub Workbook_Open()
    On Error Resume Next
    Application.Calculation = -4105
    ReapplyProtection
    RefreshAlerts True
    Application.Goto shHome.Range("A1"), True
End Sub
