Option Explicit
' ============================================================
'  Employee data entry form (sheet shForm) and employee list tools
'  Form layout: rows FIRST_ROW..LAST_ROW, two blocks of fields.
'  Hidden columns J and K hold the target column number in tblEmp.
' ============================================================
Private Const FIRST_ROW As Long = 7
Private Const LAST_ROW As Long = 18
Private Const IN_L As Long = 3    ' column C  (input, right block)
Private Const IN_R As Long = 6    ' column F  (input, left block)
Private Const MAP_L As Long = 10  ' column J  (hidden map)
Private Const MAP_R As Long = 11  ' column K  (hidden map)

Public Function EmpTable() As ListObject
    Set EmpTable = shEmp.ListObjects("tblEmp")
End Function

Public Function FindEmpRow(ByVal empID As Variant) As Long
    Dim t As ListObject, r As Variant
    Set t = EmpTable()
    FindEmpRow = 0
    If t.DataBodyRange Is Nothing Then Exit Function
    If IsNumeric(empID) Then empID = CDbl(empID)
    r = Application.Match(empID, t.ListColumns(C_ID).DataBodyRange, 0)
    If Not IsError(r) Then FindEmpRow = CLng(r)
End Function

Public Function NextEmpID() As Long
    Dim t As ListObject, m As Double
    Set t = EmpTable()
    If Not t.DataBodyRange Is Nothing Then m = Application.WorksheetFunction.Max(t.ListColumns(C_ID).DataBodyRange)
    If m < 1000 Then m = 1000
    NextEmpID = CLng(m) + 1
End Function

Private Function FieldCell(ByVal colIdx As Long) As Range
    Dim r As Long
    For r = FIRST_ROW To LAST_ROW
        If shForm.Cells(r, MAP_L).Value = colIdx Then Set FieldCell = shForm.Cells(r, IN_L): Exit Function
        If shForm.Cells(r, MAP_R).Value = colIdx Then Set FieldCell = shForm.Cells(r, IN_R): Exit Function
    Next r
End Function

Private Sub SetStatusMsg(ByVal txt As String)
    shForm.Range("F_MSG").Value = txt
End Sub

Public Sub FormClear()
    Dim r As Long
    For r = FIRST_ROW To LAST_ROW
        If Len(shForm.Cells(r, MAP_L).Value) > 0 Then shForm.Cells(r, IN_L).ClearContents
        If Len(shForm.Cells(r, MAP_R).Value) > 0 Then shForm.Cells(r, IN_R).ClearContents
    Next r
    SetStatusMsg ""
End Sub

Public Sub FormNew()
    FormClear
    FieldCell(C_ID).Value = NextEmpID()
    FieldCell(C_STATUS).Value = NR("StActive").Value
    FieldCell(C_HIRE).Value = Date
    SetStatusMsg AR("موظف جديد: أكمل البيانات ثم اضغط حفظ")
    FieldCell(C_NAME).Select
End Sub

Public Sub FormLoad()
    Dim id As Variant
    id = FieldCell(C_ID).Value
    If Len(Trim$(CStr(id))) = 0 Then
        Msg AR("أدخل الرقم الوظيفي في خانة الرقم ثم اضغط بحث"), 48
        Exit Sub
    End If
    LoadEmployee id
End Sub

Public Sub LoadEmployee(ByVal id As Variant)
    Dim idx As Long, r As Long, t As ListObject
    idx = FindEmpRow(id)
    If idx = 0 Then
        Msg AR("لا يوجد موظف بهذا الرقم: ") & id, 48
        Exit Sub
    End If
    Set t = EmpTable()
    FormClear
    For r = FIRST_ROW To LAST_ROW
        If IsNumeric(shForm.Cells(r, MAP_L).Value) And Len(shForm.Cells(r, MAP_L).Value) > 0 Then
            shForm.Cells(r, IN_L).Value = t.DataBodyRange.Cells(idx, CLng(shForm.Cells(r, MAP_L).Value)).Value
        End If
        If IsNumeric(shForm.Cells(r, MAP_R).Value) And Len(shForm.Cells(r, MAP_R).Value) > 0 Then
            shForm.Cells(r, IN_R).Value = t.DataBodyRange.Cells(idx, CLng(shForm.Cells(r, MAP_R).Value)).Value
        End If
    Next r
    SetStatusMsg AR("تم تحميل بيانات الموظف - عدّل ثم اضغط حفظ")
End Sub

Public Sub OpenInForm(ByVal id As Variant)
    Application.Goto shForm.Range("A1"), True
    LoadEmployee id
End Sub

Private Function ValidateForm() As Boolean
    ValidateForm = False
    If Len(Trim$(CStr(FieldCell(C_ID).Value))) = 0 Or Not IsNumeric(FieldCell(C_ID).Value) Then
        Msg AR("الرقم الوظيفي مطلوب ويجب أن يكون رقماً"), 48: FieldCell(C_ID).Select: Exit Function
    End If
    If Len(Trim$(CStr(FieldCell(C_NAME).Value))) = 0 Then
        Msg AR("اسم الموظف مطلوب"), 48: FieldCell(C_NAME).Select: Exit Function
    End If
    If Len(Trim$(CStr(FieldCell(C_DEPT).Value))) = 0 Then
        Msg AR("يرجى اختيار القسم"), 48: FieldCell(C_DEPT).Select: Exit Function
    End If
    If Not IsDate(FieldCell(C_HIRE).Value) Then
        Msg AR("تاريخ التعيين غير صحيح"), 48: FieldCell(C_HIRE).Select: Exit Function
    End If
    If Not IsNumeric(FieldCell(C_BASIC).Value) Or Len(CStr(FieldCell(C_BASIC).Value)) = 0 Then
        Msg AR("الراتب الأساسي مطلوب ويجب أن يكون رقماً"), 48: FieldCell(C_BASIC).Select: Exit Function
    End If
    ValidateForm = True
End Function

Public Sub FormSave()
    Dim t As ListObject, idx As Long, r As Long, isNew As Boolean, c As Long
    Dim lr As ListRow
    If Not ValidateForm() Then Exit Sub
    Set t = EmpTable()
    idx = FindEmpRow(FieldCell(C_ID).Value)
    If idx = 0 Then
        isNew = True
        Set lr = t.ListRows.Add(AlwaysInsert:=True)
        idx = lr.Index
        ' make sure calculated columns are filled in the new row
        If idx > 1 Then
            For c = 1 To t.ListColumns.Count
                If t.DataBodyRange.Cells(1, c).HasFormula And Not t.DataBodyRange.Cells(idx, c).HasFormula Then
                    t.DataBodyRange.Cells(idx, c).Formula = t.DataBodyRange.Cells(1, c).Formula
                End If
            Next c
        End If
    Else
        If Not Ask(AR("الموظف موجود مسبقاً. هل تريد تحديث بياناته؟")) Then Exit Sub
    End If
    For r = FIRST_ROW To LAST_ROW
        WriteField t, idx, r, MAP_L, IN_L
        WriteField t, idx, r, MAP_R, IN_R
    Next r
    If isNew Then
        SetStatusMsg AR("تمت إضافة الموظف بنجاح")
        Msg AR("تمت إضافة الموظف رقم ") & FieldCell(C_ID).Value & AR(" بنجاح")
    Else
        SetStatusMsg AR("تم تحديث بيانات الموظف")
        Msg AR("تم تحديث بيانات الموظف بنجاح")
    End If
End Sub

Private Sub WriteField(ByVal t As ListObject, ByVal idx As Long, ByVal r As Long, ByVal mapCol As Long, ByVal inCol As Long)
    Dim m As Variant
    m = shForm.Cells(r, mapCol).Value
    If Len(CStr(m)) = 0 Or Not IsNumeric(m) Then Exit Sub
    If t.DataBodyRange.Cells(idx, CLng(m)).HasFormula Then Exit Sub
    t.DataBodyRange.Cells(idx, CLng(m)).Value = shForm.Cells(r, inCol).Value
End Sub

Public Sub FormDelete()
    Dim idx As Long, id As Variant
    id = FieldCell(C_ID).Value
    idx = FindEmpRow(id)
    If idx = 0 Then
        Msg AR("لا يوجد موظف بهذا الرقم"), 48
        Exit Sub
    End If
    If Not Ask(AR("سيتم حذف الموظف نهائياً من السجل.") & vbCrLf & AR("للاحتفاظ بالسجل يفضّل تغيير الحالة إلى منتهي الخدمة.") & vbCrLf & AR("هل تريد المتابعة بالحذف؟")) Then Exit Sub
    EmpTable().ListRows(idx).Delete
    FormClear
    Msg AR("تم حذف الموظف")
End Sub

Public Sub FormToCard()
    Dim id As Variant
    id = FieldCell(C_ID).Value
    If FindEmpRow(id) = 0 Then Msg AR("لا يوجد موظف بهذا الرقم"), 48: Exit Sub
    shCard.Range("CardID").Value = CDbl(id)
    Application.Goto shCard.Range("A1"), True
End Sub

' ---------------------------------------------------- employee list tools
Public Sub EmpApplyFilter()
    Dim t As ListObject, txt As String, dept As String, st As String
    Set t = EmpTable()
    If t.ShowAutoFilter = False Then t.ShowAutoFilter = True
    If t.AutoFilter.FilterMode Then t.AutoFilter.ShowAllData
    txt = Trim$(CStr(shEmp.Range("EmpSearch").Value))
    dept = Trim$(CStr(shEmp.Range("EmpDeptFilter").Value))
    st = Trim$(CStr(shEmp.Range("EmpStatusFilter").Value))
    If Len(txt) > 0 Then
        If IsNumeric(txt) Then
            t.Range.AutoFilter Field:=C_ID, Criteria1:=txt
        Else
            t.Range.AutoFilter Field:=C_NAME, Criteria1:="*" & txt & "*"
        End If
    End If
    If Len(dept) > 0 And dept <> AR("الكل") Then t.Range.AutoFilter Field:=C_DEPT, Criteria1:=dept
    If Len(st) > 0 And st <> AR("الكل") Then t.Range.AutoFilter Field:=C_STATUS, Criteria1:=st
End Sub

Public Sub EmpClearFilter()
    Dim t As ListObject
    Set t = EmpTable()
    shEmp.Range("EmpSearch").ClearContents
    shEmp.Range("EmpDeptFilter").Value = AR("الكل")
    shEmp.Range("EmpStatusFilter").Value = AR("الكل")
    If t.ShowAutoFilter Then
        If t.AutoFilter.FilterMode Then t.AutoFilter.ShowAllData
    End If
End Sub

Public Sub EmpSortByDept()
    Dim t As ListObject
    Set t = EmpTable()
    With t.Sort
        .SortFields.Clear
        .SortFields.Add Key:=t.ListColumns(C_DEPT).DataBodyRange, Order:=1
        .SortFields.Add Key:=t.ListColumns(C_ID).DataBodyRange, Order:=1
        .Header = 1
        .Apply
    End With
End Sub

Public Sub EmpSortByID()
    Dim t As ListObject
    Set t = EmpTable()
    With t.Sort
        .SortFields.Clear
        .SortFields.Add Key:=t.ListColumns(C_ID).DataBodyRange, Order:=1
        .Header = 1
        .Apply
    End With
End Sub

Public Sub EmpOpenSelected()
    Dim t As ListObject, r As Long
    Set t = EmpTable()
    If TypeName(Selection) <> "Range" Then Exit Sub
    If Intersect(Selection, t.DataBodyRange) Is Nothing Then
        Msg AR("حدد أي خلية في صف الموظف أولاً"), 48
        Exit Sub
    End If
    r = Selection.Cells(1, 1).Row - t.HeaderRowRange.Row
    OpenInForm t.DataBodyRange.Cells(r, C_ID).Value
End Sub

Public Sub AddNewEmployee()
    Application.Goto shForm.Range("A1"), True
    FormNew
End Sub

Public Sub CardEdit()
    If Len(CStr(shCard.Range("CardID").Value)) = 0 Then Msg AR("اختر رقم الموظف أولاً"), 48: Exit Sub
    OpenInForm shCard.Range("CardID").Value
End Sub
