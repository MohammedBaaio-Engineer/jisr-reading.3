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
    ShowFilterArrows False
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
    ShowFilterArrows True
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

' hide / show the filter arrows of the tables (filtering by macros keeps working)
Public Sub ShowFilterArrows(ByVal showIt As Boolean)
    Dim ws As Worksheet, lo As ListObject
    On Error Resume Next
    For Each ws In ThisWorkbook.Worksheets
        For Each lo In ws.ListObjects
            If lo.ShowAutoFilter Then lo.ShowAutoFilterDropDown = showIt
        Next lo
    Next ws
End Sub

' converts the grey form buttons into coloured, rounded program-style buttons
' (runs once; the result is kept when the file is saved)
Public Sub StyleButtons()
    Dim ws As Worksheet, b As Object, shp As Object, i As Long, wasProt As Boolean
    Dim cap As String, mac As String, col As Long
    On Error Resume Next
    Application.ScreenUpdating = False
    For Each ws In ThisWorkbook.Worksheets
        If ws.Buttons.Count > 0 Then
            wasProt = ws.ProtectContents
            If wasProt Then ws.Unprotect Password:=SHEET_PWD
            For i = ws.Buttons.Count To 1 Step -1
                Set b = ws.Buttons(i)
                cap = b.Caption
                mac = b.OnAction
                If InStr(mac, "!") > 0 Then mac = Mid$(mac, InStrRev(mac, "!") + 1)
                col = ButtonColor(cap)
                Set shp = Nothing
                Err.Clear
                Set shp = ws.Shapes.AddShape(5, b.Left, b.Top, b.Width, b.Height)
                If Err.Number <> 0 Or shp Is Nothing Then GoTo nextBtn
                With shp
                    .Name = "app_btn_" & i
                    .Adjustments.Item(1) = 0.25
                    .Fill.Visible = -1
                    .Fill.Solid
                    .Fill.ForeColor.RGB = col
                    .Line.Visible = 0
                    .Shadow.Visible = 0
                    .Placement = 3
                    With .TextFrame2
                        .VerticalAnchor = 3
                        .MarginLeft = 3
                        .MarginRight = 3
                        .MarginTop = 1
                        .MarginBottom = 1
                        .WordWrap = -1
                        With .TextRange
                            .Text = cap
                            .Font.Name = "Arial"
                            .Font.Size = 10
                            .Font.Bold = -1
                            .Font.Fill.ForeColor.RGB = RGB(255, 255, 255)
                            .ParagraphFormat.Alignment = 2
                        End With
                    End With
                    .OnAction = mac
                End With
                ' keep the original button if the new one could not take the macro
                If Len(shp.OnAction) > 0 Then
                    b.Delete
                Else
                    shp.Delete
                End If
nextBtn:
                Err.Clear
            Next i
            If wasProt Then ws.Protect Password:=SHEET_PWD, UserInterfaceOnly:=True, AllowFiltering:=True, AllowFormattingColumns:=True
        End If
    Next ws
    Application.ScreenUpdating = True
End Sub

Private Function ButtonColor(ByVal cap As String) As Long
    If InStr(cap, AR("حذف")) > 0 Or InStr(cap, AR("رفض")) > 0 Then
        ButtonColor = RGB(192, 0, 0)
    ElseIf InStr(cap, AR("حفظ")) > 0 Or InStr(cap, AR("اعتماد")) > 0 Or InStr(cap, AR("جديد")) > 0 Or InStr(cap, AR("إضافة")) > 0 Then
        ButtonColor = RGB(84, 130, 53)
    ElseIf InStr(cap, "PDF") > 0 Or InStr(cap, AR("تصدير")) > 0 Or InStr(cap, AR("نسخة")) > 0 Or InStr(cap, AR("طباعة")) > 0 Then
        ButtonColor = RGB(197, 90, 17)
    ElseIf InStr(cap, AR("الرئيسية")) > 0 Then
        ButtonColor = RGB(31, 56, 100)
    ElseIf InStr(cap, AR("قفل")) > 0 Or InStr(cap, AR("فتح الأوراق")) > 0 Or InStr(cap, AR("وضع البرنامج")) > 0 Then
        ButtonColor = RGB(89, 89, 89)
    Else
        ButtonColor = RGB(47, 85, 151)
    End If
End Function
