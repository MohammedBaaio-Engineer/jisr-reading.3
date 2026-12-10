Option Explicit

Private Sub Workbook_Open()
    On Error Resume Next
    Application.Calculation = -4105
    StyleButtons
    ReapplyProtection
    RefreshAlerts True
    Application.Goto shHome.Range("A1"), True
    EnterAppMode
End Sub

Private Sub Workbook_SheetActivate(ByVal Sh As Object)
    On Error Resume Next
    If AppModeOn Then
        ApplyWindow
    Else
        ActiveWindow.DisplayHeadings = True
    End If
End Sub

Private Sub Workbook_Activate()
    If AppModeOn Then EnterAppMode
End Sub

Private Sub Workbook_Deactivate()
    ' give other open workbooks the normal Excel interface
    If AppModeOn Then RestoreExcelUI
End Sub

Private Sub Workbook_BeforeClose(Cancel As Boolean)
    RestoreExcelUI
    ClearKeys
End Sub
