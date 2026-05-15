<?php

namespace App\Helpers;

class ExcelGenerator
{
    /**
     * Generate a CSV file that Excel can read
     * This is a simpler alternative to XLSX that works without ZipArchive
     */
    public static function generate($title, $headers, $data, $summary = null)
    {
        $csv = '';

        // Add title
        $csv .= self::escapeCsv($title) . "\n";

        // Add summary if provided
        if ($summary) {
            $csv .= "\n";
            foreach ($summary as $key => $value) {
                $csv .= self::escapeCsv($key) . ',' . self::escapeCsv($value) . "\n";
            }
            $csv .= "\n";
        }

        // Add headers
        $csv .= implode(',', array_map([self::class, 'escapeCsv'], $headers)) . "\n";

        // Add data rows
        foreach ($data as $row) {
            $csv .= implode(',', array_map([self::class, 'escapeCsv'], $row)) . "\n";
        }

        return $csv;
    }

    /**
     * Escape CSV values
     */
    private static function escapeCsv($value)
    {
        $value = (string) $value;
        
        // If the value contains comma, newline, or double quote, wrap it in quotes and escape quotes
        if (strpos($value, ',') !== false || strpos($value, "\n") !== false || strpos($value, '"') !== false) {
            return '"' . str_replace('"', '""', $value) . '"';
        }
        
        return $value;
    }
}
