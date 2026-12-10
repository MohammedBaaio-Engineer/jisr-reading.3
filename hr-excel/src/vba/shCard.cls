Option Explicit

' Double-click the employee name on the card to edit the record
Private Sub Worksheet_BeforeDoubleClick(ByVal Target As Range, Cancel As Boolean)
    If Intersect(Target, Me.Range("CardName")) Is Nothing Then Exit Sub
    Cancel = True
    If Len(CStr(Me.Range("CardID").Value)) > 0 Then OpenInForm Me.Range("CardID").Value
End Sub
