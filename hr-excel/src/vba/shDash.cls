Option Explicit

' Double-click a department name in the department table to filter the dashboard
Private Sub Worksheet_BeforeDoubleClick(ByVal Target As Range, Cancel As Boolean)
    If Intersect(Target, Me.Range("DashDeptList")) Is Nothing Then Exit Sub
    If Len(CStr(Target.Cells(1, 1).Value)) = 0 Then Exit Sub
    Cancel = True
    Me.Range("DashDept").Value = Target.Cells(1, 1).Value
End Sub
