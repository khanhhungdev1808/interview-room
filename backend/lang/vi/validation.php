<?php

return [
    'required' => 'Vui lòng nhập :attribute.',
    'required_if' => 'Vui lòng nhập :attribute.',
    'string' => ':attribute không hợp lệ.',
    'integer' => ':attribute phải là số nguyên.',
    'email' => ':attribute không đúng định dạng.',
    'unique' => ':attribute này đã được dùng.',
    'confirmed' => 'Hai lần nhập :attribute không khớp.',
    'enum' => ':attribute không hợp lệ.',
    'in' => ':attribute không hợp lệ.',
    'min' => ['string' => ':attribute cần ít nhất :min ký tự.', 'numeric' => ':attribute tối thiểu là :min.'],
    'max' => ['string' => ':attribute dài tối đa :max ký tự.', 'numeric' => ':attribute tối đa là :max.'],
    'attributes' => [
        'name' => 'tên',
        'email' => 'email',
        'password' => 'mật khẩu',
        'content' => 'câu trả lời',
        'track' => 'mảng',
        'level' => 'cấp độ',
        'question_count' => 'số câu',
        'job_description' => 'tin tuyển dụng',
    ],
];
