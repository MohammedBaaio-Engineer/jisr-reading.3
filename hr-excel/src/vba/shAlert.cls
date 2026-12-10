Option Explicit

' Double-click an employee number in the alerts list to open the employee card
Private Sub Worksheet_BeforeDoubleClick(ByVal Target As Range, Cancel As Boolean)
    If Target.Column <> 3 Or Target.Row < 6 Then Exit Sub
    If Len(CStr(Target.Value)) = 0 Then Exit Sub
    Cancel = True
    shCard.Range("CardID").Value = Target.Value
    Application.Goto shCard.Range("A1"), True
End Sub
