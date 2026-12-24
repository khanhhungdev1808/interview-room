<?php

namespace App\Enums;

enum Track: string
{
    case Vue = 'vue';
    case React = 'react';
    case Laravel = 'laravel';
    case Spring = 'spring';
    case Sql = 'sql';
    case Web = 'web';
    case Oop = 'oop';
    case Dsa = 'dsa';
    case Devops = 'devops';
    case Hr = 'hr';

    public function label(): string
    {
        return match ($this) {
            self::Vue => 'Vue',
            self::React => 'React',
            self::Laravel => 'Laravel',
            self::Spring => 'Spring Boot',
            self::Sql => 'SQL và database',
            self::Web => 'Nền tảng web',
            self::Oop => 'OOP và Java',
            self::Dsa => 'Cấu trúc dữ liệu',
            self::Devops => 'Git và DevOps',
            self::Hr => 'Hành vi và HR',
        };
    }
}
