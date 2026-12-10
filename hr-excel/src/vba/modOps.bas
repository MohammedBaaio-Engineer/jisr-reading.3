Option Explicit
' ============================================================
'  Leaves, attendance, loans and performance tools
' ============================================================
Private Const LV_NO As Long = 1
Private Const LV_ID As Long = 2
Private Const LV_TYPE As Long = 5
Private Const LV_FROM As Long = 6
Private Const LV_TO As Long = 7
Private Const LV_STATUS As Long = 9
Private Const LV_BAL As Long = 10

Private Function NextNumber(ByVal t As ListObject, ByVal col As Long, ByVal base As Long) As Long
    Dim m As Double
    If Not t.DataBodyRange Is Nothing Then m = Application.WorksheetFunction.Max(t.ListColumns(col).DataBodyRange)
    If m < base Then m = base
    NextNumber = CLng(m) + 1
End Function

Private Function AddRow(ByVal t As ListObject) As Long
    Dim lr As ListRow, c As Long, idx As Long
    Set lr = t.ListRows.Add(AlwaysInsert:=True)
    idx = lr.Index
    If idx > 1 Then
        For c = 1 To t.ListColumns.Count
            If t.DataBodyRange.Cells(1, c).HasFormula And Not t.DataBodyRange.Cells(idx, c).HasFormula Then
                t.DataBodyRange.Cells(idx, c).Formula = t.DataBodyRange.Cells(1, c).Formula
            End If
        Next c
    End If
    AddRow = idx
End Function

' ---------------------------------------------------- leaves
Public Sub NewLeave()
    Dim t As ListObject, idx As Long
    Set t = shLeave.ListObjects("tblLeave")
    idx = AddRow(t)
    t.DataBodyRange.Cells(idx, LV_NO).Value = NextNumber(t, LV_NO, 5000)
    t.DataBodyRange.Cells(idx, LV_TYPE).Value = NR("LvAnnual").Value
    t.DataBodyRange.Cells(idx, LV_FROM).Value = Date
    t.DataBodyRange.Cells(idx, LV_TO).Value = Date
    t.DataBodyRange.Cells(idx, LV_STATUS).Value = NR("ReqPending").Value
    Application.Goto t.DataBodyRange.Cells(idx, LV_ID), True
End Sub

Public Sub ApproveLeave()
    SetLeaveStatus CStr(NR("ReqApproved").Value)
End Sub

Public Sub RejectLeave()
    SetLeaveStatus CStr(NR("ReqRejected").Value)
End Sub

Private Sub SetLeaveStatus(ByVal st As String)
    Dim t As ListObject, isect As Range, blk As Range, rw As Range
    Dim r As Long, n As Long, warn As String
    Set t = shLeave.ListObjects("tblLeave")
    If Not ActiveSheet Is shLeave Or TypeName(Selection) <> "Range" Then
        Msg AR("حدد طلبات الإجازة في ورقة الإجازات أولاً"), 48
        Exit Sub
    End If
    Set isect = Intersect(Selection.EntireRow, t.DataBodyRange)
    If isect Is Nothing Then
        Msg AR("حدد صفاً أو أكثر من جدول الإجازات"), 48
        Exit Sub
    End If
    For Each blk In isect.Areas
        For Each rw In blk.Rows
            r = rw.Row - t.HeaderRowRange.Row
            t.DataBodyRange.Cells(r, LV_STATUS).Value = st
            n = n + 1
        Next rw
    Next blk
    Application.Calculate
    If st = CStr(NR("ReqApproved").Value) Then
        For Each blk In isect.Areas
            For Each rw In blk.Rows
                r = rw.Row - t.HeaderRowRange.Row
                If t.DataBodyRange.Cells(r, LV_TYPE).Value = NR("LvAnnual").Value Then
                    If IsNumeric(t.DataBodyRange.Cells(r, LV_BAL).Value) Then
                        If t.DataBodyRange.Cells(r, LV_BAL).Value < 0 Then
                            warn = warn & vbCrLf & t.DataBodyRange.Cells(r, LV_ID).Value
                        End If
                    End If
                End If
            Next rw
        Next blk
    End If
    If Len(warn) > 0 Then
        Msg AR("تم تحديث ") & n & AR(" طلب.") & vbCrLf & AR("تنبيه: الموظفون التالية أرقامهم تجاوزوا رصيد الإجازة السنوية:") & warn, 48
    Else
        Msg AR("تم تحديث حالة ") & n & AR(" طلب إلى: ") & st
    End If
End Sub

' ---------------------------------------------------- attendance
Public Sub NewAttendance()
    Dim t As ListObject, idx As Long
    Set t = shAtt.ListObjects("tblAtt")
    idx = AddRow(t)
    t.DataBodyRange.Cells(idx, 1).Value = Date
    t.DataBodyRange.Cells(idx, 5).Value = NR("AtAbs").Value
    t.DataBodyRange.Cells(idx, 6).Value = 1
    Application.Goto t.DataBodyRange.Cells(idx, 2), True
End Sub

' ---------------------------------------------------- loans
Public Sub NewLoan()
    Dim t As ListObject, idx As Long
    Set t = shLoan.ListObjects("tblLoan")
    idx = AddRow(t)
    t.DataBodyRange.Cells(idx, 1).Value = NextNumber(t, 1, 700)
    t.DataBodyRange.Cells(idx, 4).Value = Date
    t.DataBodyRange.Cells(idx, 6).Value = 6
    t.DataBodyRange.Cells(idx, 8).Value = DateSerial(Year(Date), Month(Date) + 1, 1)
    Application.Goto t.DataBodyRange.Cells(idx, 2), True
End Sub

' ---------------------------------------------------- performance
Public Sub NewEvaluation()
    Dim t As ListObject, idx As Long
    Set t = shPerf.ListObjects("tblPerf")
    idx = AddRow(t)
    t.DataBodyRange.Cells(idx, 4).Value = CStr(Year(Date))
    Application.Goto t.DataBodyRange.Cells(idx, 1), True
End Sub
