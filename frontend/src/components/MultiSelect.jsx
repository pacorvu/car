import React, { useState } from 'react';
import {
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Button,
  Checkbox,
  Text,
  Flex,
  Input,
  IconButton,
  Divider,
  Box
} from '@chakra-ui/react';
import { ChevronDownIcon, AddIcon } from '@chakra-ui/icons';

const MultiSelect = ({ label, options, selectedValues, onChange, allowAdd = false }) => {
  // options: [{ label: 'Option 1', value: '1' }, ...]
  // selectedValues: ['1', '2']
  // onChange: (newValues) => void
  const [newValue, setNewValue] = useState('');

  const handleToggle = (value) => {
    if (selectedValues.includes(value)) {
      onChange(selectedValues.filter(v => v !== value));
    } else {
      onChange([...selectedValues, value]);
    }
  };

  // Helper to convert to CamelCase (Title Case) as requested
  const toCamelCase = (str) => {
    return str
      .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => {
        return index === 0 ? word.toLowerCase() : word.toUpperCase();
      })
      .replace(/\s+/g, '');
  };
  
  // Actually user said "Camel case whatever the use input gives"
  // But for languages "English", "Kannada" is better. 
  // "Camel Case" often means Title Case in non-tech speak. 
  // "computer science" -> "Computer Science"
  // I'll stick to Title Case for display purposes as it's standard. 
  // If they REALLY mean camelCase (e.g. javaScript), I'll do that? 
  // Let's do Title Case which is safer for "Languages".
  const toTitleCase = (str) => {
    return str.replace(
      /\w\S*/g,
      text => text.charAt(0).toUpperCase() + text.substring(1).toLowerCase()
    );
  };

  const handleAdd = () => {
    if (!newValue.trim()) return;
    // Format: Title Case
    const formatted = toTitleCase(newValue.trim());
    
    // Check if already exists in selected
    if (!selectedValues.includes(formatted)) {
       onChange([...selectedValues, formatted]);
    }
    setNewValue('');
  };

  const selectedCount = selectedValues.length;

  return (
    <Menu closeOnSelect={false}>
      <MenuButton 
        as={Button} 
        rightIcon={<ChevronDownIcon />} 
        variant="outline" 
        bg="white" 
        fontWeight="normal"
        textAlign="left"
        w="100%"
        justifyContent="space-between"
      >
        <Flex align="center">
          <Text isTruncated maxW="150px">
            {selectedCount > 0 ? `${label} (${selectedCount})` : label}
          </Text>
        </Flex>
      </MenuButton>
      <MenuList maxH="300px" overflowY="auto">
        {options.map((opt) => (
          <MenuItem 
            key={opt.value} 
            onClick={() => {
              handleToggle(opt.value);
            }}
          >
            <Checkbox 
              isChecked={selectedValues.includes(opt.value)}
              pointerEvents="none" // let the menu item handle click
              mr={2}
            />
            {opt.label}
          </MenuItem>
        ))}
        {/* Render selected values that are NOT in options (custom added) */}
        {selectedValues
          .filter(val => !options.find(opt => opt.value === val))
          .map(val => (
             <MenuItem 
              key={val} 
              onClick={() => handleToggle(val)}
            >
              <Checkbox 
                isChecked={true}
                pointerEvents="none"
                mr={2}
              />
              {val} (Custom)
            </MenuItem>
          ))
        }

        {allowAdd && (
          <>
            <Divider my={2} />
            <Box px={3} py={2}>
              <Flex>
                <Input 
                  size="sm" 
                  placeholder="Add new..." 
                  value={newValue} 
                  onChange={(e) => setNewValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault(); // prevent form submit
                      handleAdd();
                    }
                  }}
                />
                <IconButton 
                  icon={<AddIcon />} 
                  size="sm" 
                  ml={2} 
                  onClick={handleAdd}
                  aria-label="Add"
                />
              </Flex>
            </Box>
          </>
        )}
      </MenuList>
    </Menu>
  );
};

export default MultiSelect;
