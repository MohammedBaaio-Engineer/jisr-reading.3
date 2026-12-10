Option Explicit
' ============================================================
'  Application mode: hides Excel's ribbon, formula bar, headings,
'  sheet tabs and status bar so the workbook looks like a program.
'  Ctrl+Shift+E toggles between program mode and normal Excel.
' ============================================================
Public AppModeOn As Boolean
Private RibbonMinimized As Boolean

Private Sub SetRibbon(ByVal showIt As Boolean)
    On Error Resume Next
    If showIt Then
        Application.ExecuteExcel4Macro "SHOW.TOOLBAR(""Ribbon"",True)"
        If RibbonMinimized Then
            Application.CommandBars.ExecuteMso "MinimizeRibbon"
            RibbonMinimized = False
        End If
    Else
        Application.ExecuteExcel4Macro "SHOW.TOOLBAR(""Ribbon"",False)"
        ' fallback when Excel 4 macros are blocked: collapse the ribbon
        If Application.CommandBars("Ribbon").Height > 100 Then
            Application.CommandBars.ExecuteMso "MinimizeRibbon"
            RibbonMinimized = True
        End If
    End If
End Sub

Public Sub ApplyWindow()
    On Error Resume Next
    If Not AppModeOn Then Exit Sub
    With ActiveWindow
        .DisplayHeadings = False
        .DisplayGridlines = False
        .DisplayWorkbookTabs = False
        .DisplayHorizontalScrollBar = True
        .DisplayVerticalScrollBar = True
    End With
End Sub

Public Sub EnterAppMode()
    On Error Resume Next
    AppModeOn = True
    Application.ScreenUpdating = False
    SetRibbon False
    Application.DisplayFormulaBar = False
    Application.DisplayStatusBar = False
    Application.Caption = AR("نظام شؤون الموظفين")
    Application.WindowState = -4137   ' xlMaximized
    ActiveWindow.WindowState = -4137
    ApplyWindow
    Application.OnKey "^+e", "ToggleAppMode"
    Application.OnKey "^+E", "ToggleAppMode"
    Application.ScreenUpdating = True
End Sub

' restores Excel's normal look without changing the stored mode
Public Sub RestoreExcelUI()
    On Error Resume Next
    SetRibbon True
    Application.DisplayFormulaBar = True
    Application.DisplayStatusBar = True
    Application.Caption = Empty
    With ActiveWindow
        .DisplayHeadings = True
        .DisplayWorkbookTabs = True
        .DisplayHorizontalScrollBar = True
        .DisplayVerticalScrollBar = True
    End With
End Sub

Public Sub ExitAppMode()
    AppModeOn = False
    RestoreExcelUI
End Sub

Public Sub ToggleAppMode()
    If AppModeOn Then
        ExitAppMode
    Else
        EnterAppMode
    End If
End Sub

Public Sub ClearKeys()
    On Error Resume Next
    Application.OnKey "^+e"
    Application.OnKey "^+E"
End Sub
