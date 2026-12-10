Option Explicit

' Double-click an employee number to open the record in the entry form
Private Sub Worksheet_BeforeDoubleClick(ByVal Target As Range, Cancel As Boolean)
    Dim t As ListObject
    Set t = Me.ListObjects("tblEmp")
    If t.DataBodyRange Is Nothing Then Exit Sub
    If Intersect(Target, t.ListColumns(1).DataBodyRange) Is Nothing Then Exit Sub
    If Len(CStr(Target.Cells(1, 1).Value)) = 0 Then Exit Sub
    Cancel = True
    OpenInForm Target.Cells(1, 1).Value
End Sub

Private Sub Worksheet_Change(ByVal Target As Range)
    If Not Intersect(Target, Me.Range("EmpDeptFilter,EmpStatusFilter")) Is Nothing Then
        EmpApplyFilter
    End If
End Sub
