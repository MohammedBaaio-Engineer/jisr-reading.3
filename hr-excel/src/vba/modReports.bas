Option Explicit
' ============================================================
'  Alerts, dashboard, export and backup tools
' ============================================================
Private Const AL_FIRST As Long = 6
Private Const AL_COL As Long = 2   ' column B

Public Sub RefreshAlertsButton()
    RefreshAlerts False
End Sub

Public Sub RefreshAlerts(Optional ByVal silent As Boolean = True)
    Dim emp As Variant, lv As Variant, i As Long, n As Long, d As Long
    Dim out() As Variant, days As Long, term As String, pending As String
    Dim tLv As ListObject, cnt As Long
    Dim sContract As String, sID As String, sProb As String, sLeave As String
    Dim pExpired As String, pUrgent As String, pFollow As String
    sContract = AR("انتهاء العقد")
    sID = AR("انتهاء الهوية / الإقامة")
    sProb = AR("انتهاء فترة التجربة")
    sLeave = AR("طلب إجازة بانتظار الاعتماد")
    pExpired = AR("منتهي")
    pUrgent = AR("عاجل")
    pFollow = AR("متابعة")
    term = StatusTerminated()
    pending = CStr(NR("ReqPending").Value)
    days = NR("AlertDays").Value
    If days <= 0 Then days = 60

    emp = EmpTable().DataBodyRange.Value
    Set tLv = shLeave.ListObjects("tblLeave")
    If Not tLv.DataBodyRange Is Nothing Then lv = tLv.DataBodyRange.Value
    ReDim out(1 To (UBound(emp, 1) * 3 + 500), 1 To 7)

    For i = 1 To UBound(emp, 1)
        If Len(CStr(emp(i, C_ID))) > 0 And emp(i, C_STATUS) <> term Then
            If IsDate(emp(i, C_CEND)) Then
                d = CLng(CDate(emp(i, C_CEND)) - Date)
                If d <= days Then AddAlert out, n, sContract, emp, i, CDate(emp(i, C_CEND)), d, pExpired, pUrgent, pFollow
            End If
            If IsDate(emp(i, C_IDEXP)) Then
                d = CLng(CDate(emp(i, C_IDEXP)) - Date)
                If d <= days Then AddAlert out, n, sID, emp, i, CDate(emp(i, C_IDEXP)), d, pExpired, pUrgent, pFollow
            End If
            If IsDate(emp(i, C_HIRE)) Then
                d = CLng(CDate(emp(i, C_HIRE)) + 90 - Date)
                If d >= 0 And d <= days Then AddAlert out, n, sProb, emp, i, CDate(emp(i, C_HIRE)) + 90, d, pExpired, pUrgent, pFollow
            End If
        End If
    Next i

    If IsArray(lv) Then
        For i = 1 To UBound(lv, 1)
            If lv(i, 9) = pending And Len(CStr(lv(i, 2))) > 0 Then
                n = n + 1
                out(n, 1) = sLeave
                out(n, 2) = lv(i, 2)
                out(n, 3) = lv(i, 3)
                out(n, 4) = lv(i, 4)
                If IsDate(lv(i, 6)) Then
                    out(n, 5) = CDate(lv(i, 6))
                    out(n, 6) = CLng(CDate(lv(i, 6)) - Date)
                End If
                out(n, 7) = pUrgent
            End If
        Next i
    End If

    Application.ScreenUpdating = False
    With shAlert
        .Range(.Cells(AL_FIRST, AL_COL), .Cells(AL_FIRST + 2000, AL_COL + 6)).ClearContents
        If n > 0 Then
            Dim res() As Variant, j As Long, k As Long
            ReDim res(1 To n, 1 To 7)
            For j = 1 To n
                For k = 1 To 7
                    res(j, k) = out(j, k)
                Next k
            Next j
            .Cells(AL_FIRST, AL_COL).Resize(n, 7).Value = res
            .Cells(AL_FIRST, AL_COL).Resize(n, 7).Sort Key1:=.Cells(AL_FIRST, AL_COL + 5), Order1:=1, Header:=2
        End If
        .Range("AlertStamp").Value = Now
    End With
    Application.ScreenUpdating = True
    If Not silent Then
        If n = 0 Then
            Msg AR("لا توجد تنبيهات حالياً")
        Else
            Msg AR("تم تحديث التنبيهات - عدد التنبيهات: ") & n
        End If
    End If
End Sub

Private Sub AddAlert(ByRef out() As Variant, ByRef n As Long, ByVal kind As String, ByRef emp As Variant, ByVal i As Long, _
                     ByVal dt As Date, ByVal d As Long, ByVal pExpired As String, ByVal pUrgent As String, ByVal pFollow As String)
    n = n + 1
    out(n, 1) = kind
    out(n, 2) = emp(i, C_ID)
    out(n, 3) = emp(i, C_NAME)
    out(n, 4) = emp(i, C_DEPT)
    out(n, 5) = dt
    out(n, 6) = d
    If d < 0 Then
        out(n, 7) = pExpired
    ElseIf d <= 30 Then
        out(n, 7) = pUrgent
    Else
        out(n, 7) = pFollow
    End If
End Sub

' ---------------------------------------------------- dashboard
Public Sub RefreshDashboard()
    Application.CalculateFull
    RefreshAlerts True
    Application.Goto shDash.Range("A1"), True
End Sub

Public Sub ResetDashFilters()
    Application.EnableEvents = False
    NR("DashDept").Value = NR("AllLabel").Value
    NR("DashNat").Value = NR("AllLabel").Value
    Application.EnableEvents = True
    Application.Calculate
End Sub

' ---------------------------------------------------- export / backup
Public Sub ExportActivePDF()
    Dim f As String
    f = OutFolder("Reports")
    If Len(f) = 0 Then Exit Sub
    f = f & Application.PathSeparator & ActiveSheet.CodeName & "_" & Format(Now, "yyyymmdd_hhnn") & ".pdf"
    ActiveSheet.ExportAsFixedFormat Type:=0, Filename:=f, Quality:=0, OpenAfterPublish:=True
End Sub

Public Sub ExportDashPDF()
    Dim f As String
    f = OutFolder("Reports")
    If Len(f) = 0 Then Exit Sub
    f = f & Application.PathSeparator & "Dashboard_" & Format(Now, "yyyymmdd_hhnn") & ".pdf"
    shDash.ExportAsFixedFormat Type:=0, Filename:=f, Quality:=0, OpenAfterPublish:=True
End Sub

Public Sub BackupWorkbook()
    Dim f As String
    f = OutFolder("Backups")
    If Len(f) = 0 Then Exit Sub
    f = f & Application.PathSeparator & "HR_Backup_" & Format(Now, "yyyymmdd_hhnnss") & ".xlsm"
    ThisWorkbook.SaveCopyAs f
    Msg AR("تم حفظ نسخة احتياطية في:") & vbCrLf & f
End Sub

Public Sub ExportEmployees()
    Dim wb As Workbook, src As Range
    Set src = EmpTable().Range
    Application.ScreenUpdating = False
    Set wb = Workbooks.Add(-4167)  ' xlWBATWorksheet
    src.Copy
    With wb.Worksheets(1)
        .Range("A1").PasteSpecial -4163   ' values
        .Range("A1").PasteSpecial -4122   ' formats
        .DisplayRightToLeft = True
        .Columns.AutoFit
        .Range("A1").Select
    End With
    Application.CutCopyMode = False
    Application.ScreenUpdating = True
    Msg AR("تم تصدير بيانات الموظفين إلى ملف جديد - احفظه باسم مناسب")
End Sub

Public Sub ShowHelp()
    Application.Goto shHome.Range("HelpStart"), True
End Sub
