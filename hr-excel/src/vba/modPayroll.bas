Option Explicit
' ============================================================
'  Payroll: month navigation, posting to archive, payslip PDFs
'  Payroll grid = named range P_Data (sheet shPay)
' ============================================================
Private Const P_ID As Long = 2
Private Const P_NAME As Long = 3
Private Const P_DEPT As Long = 4
Private Const P_NAT As Long = 5
Private Const P_GROSS As Long = 13
Private Const P_DED As Long = 23
Private Const P_NET As Long = 24

Public Sub NextMonth()
    ShiftMonth 1
End Sub

Public Sub PrevMonth()
    ShiftMonth -1
End Sub

Private Sub ShiftMonth(ByVal n As Long)
    Dim d As Date
    d = DateSerial(NR("PayYear").Value, NR("PayMonth").Value + n, 1)
    NR("PayYear").Value = Year(d)
    NR("PayMonth").Value = Month(d)
    Application.Calculate
End Sub

Public Sub PostPayroll()
    Dim t As ListObject, ms As Date, data As Variant, outArr() As Variant
    Dim i As Long, n As Long, k As Long, r As Long, existing As Long
    Set t = shArch.ListObjects("tblArch")
    Application.Calculate
    ms = NR("MStart").Value
    data = NR("P_Data").Value
    For i = 1 To UBound(data, 1)
        If Len(CStr(data(i, P_ID))) > 0 Then n = n + 1
    Next i
    If n = 0 Then
        Msg AR("لا توجد بيانات في مسير الرواتب"), 48
        Exit Sub
    End If
    If Not t.DataBodyRange Is Nothing Then
        existing = Application.WorksheetFunction.CountIf(t.ListColumns(1).DataBodyRange, ms)
    End If
    If existing > 0 Then
        If Not Ask(AR("مسير هذا الشهر مُرحّل مسبقاً (") & existing & AR(" سجل). هل تريد استبداله بالمسير الحالي؟")) Then Exit Sub
    Else
        If Not Ask(AR("سيتم اعتماد وترحيل مسير شهر ") & Format(ms, "mm/yyyy") & AR(" لعدد ") & n & AR(" موظف. هل تريد المتابعة؟")) Then Exit Sub
    End If
    FastOn
    On Error GoTo fail
    ' remove previously posted rows of the same month
    If existing > 0 Then
        For r = t.ListRows.Count To 1 Step -1
            If t.DataBodyRange.Cells(r, 1).Value = ms Then t.ListRows(r).Delete
        Next r
    End If
    ReDim outArr(1 To n, 1 To 11)
    k = 0
    For i = 1 To UBound(data, 1)
        If Len(CStr(data(i, P_ID))) > 0 Then
            k = k + 1
            outArr(k, 1) = ms
            outArr(k, 2) = Year(ms)
            outArr(k, 3) = Month(ms)
            outArr(k, 4) = data(i, P_ID)
            outArr(k, 5) = data(i, P_NAME)
            outArr(k, 6) = data(i, P_DEPT)
            outArr(k, 7) = data(i, P_NAT)
            outArr(k, 8) = data(i, P_GROSS)
            outArr(k, 9) = data(i, P_DED)
            outArr(k, 10) = data(i, P_NET)
            outArr(k, 11) = Now
        End If
    Next i
    Dim startCell As Range
    If t.DataBodyRange Is Nothing Then
        Set startCell = t.HeaderRowRange.Cells(1, 1).Offset(1, 0)
        startCell.Resize(n, 11).Value = outArr
        t.Resize t.HeaderRowRange.Resize(n + 1)
    Else
        Set startCell = t.Range.Cells(t.Range.Rows.Count + 1, 1)
        startCell.Resize(n, 11).Value = outArr
        t.Resize t.Range.Resize(t.Range.Rows.Count + n)
    End If
    FastOff
    Msg AR("تم ترحيل المسير بنجاح إلى أرشيف الرواتب") & vbCrLf & AR("عدد الموظفين: ") & n & vbCrLf & AR("صافي الرواتب: ") & Format(Application.WorksheetFunction.Sum(Application.Index(data, 0, P_NET)), "#,##0.00")
    Exit Sub
fail:
    FastOff
    Msg AR("حدث خطأ أثناء الترحيل: ") & Err.Description, 16
End Sub

' ---------------------------------------------------- payslips
Private Function SlipFolder() As String
    SlipFolder = OutFolder("Payslips_" & Format(NR("MStart").Value, "yyyy-mm"))
End Function

Public Sub ExportSlipPDF()
    Dim f As String, id As Variant
    id = shSlip.Range("SlipID").Value
    If Len(CStr(id)) = 0 Then Msg AR("اختر رقم الموظف أولاً"), 48: Exit Sub
    f = SlipFolder()
    If Len(f) = 0 Then Exit Sub
    f = f & Application.PathSeparator & "Payslip_" & id & ".pdf"
    shSlip.ExportAsFixedFormat Type:=0, Filename:=f, Quality:=0, IncludeDocProperties:=True, IgnorePrintAreas:=False, OpenAfterPublish:=True
End Sub

Public Sub ExportAllSlips()
    Dim data As Variant, i As Long, n As Long, f As String, keep As Variant
    data = NR("P_Data").Value
    f = SlipFolder()
    If Len(f) = 0 Then Exit Sub
    If Not Ask(AR("سيتم إنشاء ملف PDF لقسيمة راتب كل موظف في المجلد:") & vbCrLf & f & vbCrLf & AR("هل تريد المتابعة؟")) Then Exit Sub
    keep = shSlip.Range("SlipID").Value
    Application.ScreenUpdating = False
    On Error GoTo fail
    For i = 1 To UBound(data, 1)
        If Len(CStr(data(i, P_ID))) > 0 Then
            shSlip.Range("SlipID").Value = data(i, P_ID)
            Application.Calculate
            Application.StatusBar = "PDF " & data(i, P_ID)
            shSlip.ExportAsFixedFormat Type:=0, Filename:=f & Application.PathSeparator & "Payslip_" & data(i, P_ID) & ".pdf", Quality:=0, OpenAfterPublish:=False
            n = n + 1
        End If
    Next i
    shSlip.Range("SlipID").Value = keep
    Application.StatusBar = False
    Application.ScreenUpdating = True
    Msg AR("تم إنشاء ") & n & AR(" قسيمة راتب بصيغة PDF في المجلد:") & vbCrLf & f
    Exit Sub
fail:
    shSlip.Range("SlipID").Value = keep
    Application.StatusBar = False
    Application.ScreenUpdating = True
    Msg AR("حدث خطأ أثناء التصدير: ") & Err.Description, 16
End Sub

Public Sub PrintSlip()
    shSlip.PrintPreview
End Sub

Public Sub ExportPayrollPDF()
    Dim f As String
    f = OutFolder("Reports")
    If Len(f) = 0 Then Exit Sub
    f = f & Application.PathSeparator & "Payroll_" & Format(NR("MStart").Value, "yyyy-mm") & ".pdf"
    shPay.ExportAsFixedFormat Type:=0, Filename:=f, Quality:=0, OpenAfterPublish:=True
End Sub
